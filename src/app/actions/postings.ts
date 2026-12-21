"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { POSTINGS_MAX_PER_USER } from "@/lib/limits";
import { rawTextSchema, toFieldErrors, type FieldErrors, type PostingDraft } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { analyzePosting, type AnalyzeFailureReason } from "@/server/ai/analyze-posting";
import { consumeAiQuota } from "@/server/ai/usage";
import { countPostings, createPosting, findPostingIdByHash, postingLimitMessage, findPostingIdByRawText } from "@/server/postings/create-posting";
import { formText, parseDraftForm } from "@/server/postings/draft-form";
import { findSimilarPostings, type SimilarPosting } from "@/server/postings/queries";
import { hashImages, parseImages } from "@/server/postings/images";
import { checkRateLimit, rateLimitMessage } from "@/server/rate-limit";
import { createSourceToken, verifySourceToken } from "@/server/postings/source-token";

// ─────────────────────────────────────────────
// 1) 분석: 텍스트 또는 이미지 → (중복이면 AI 생략) → AI 구조화 결과 또는 수동 입력 안내
// ─────────────────────────────────────────────

export type InputMode = "text" | "image";

/** 확인 폼으로 넘길 출처 정보. 이미지 입력이면 서명된 이미지 해시를 함께 보낸다. */
export type DraftSource = { mode: InputMode; rawText: string; sourceToken: string | null };

export type AnalyzeState =
  | { status: "idle" }
  | { status: "invalid"; error: string }
  | { status: "duplicate"; postingId: string }
  /** drafts: 포지션별 초안. 2개 이상이면 확인 폼에서 하나를 고른다 (AI 호출은 한 번) */
  | { status: "draft"; source: DraftSource; drafts: PostingDraft[]; similar: SimilarPosting[] }
  | { status: "manual"; source: DraftSource; reason: AnalyzeFailureReason | "DAILY_LIMIT" };

export async function analyzePostingAction(_prev: AnalyzeState, formData: FormData): Promise<AnalyzeState> {
  const user = await requireUser();
  const rate = await checkRateLimit(user.id, "ai");
  if (!rate.ok) return { status: "invalid", error: rateLimitMessage(rate.retryAfterSec) };
  const mode: InputMode = formData.get("mode") === "image" ? "image" : "text";

  if (mode === "text") {
    const parsed = rawTextSchema.safeParse(String(formData.get("rawText") ?? ""));
    if (!parsed.success) {
      return { status: "invalid", error: parsed.error.issues[0]?.message ?? "입력을 확인해 주세요." };
    }
    const rawText = parsed.data;

    // 같은 원문은 다시 분석하지 않는다 (비용 절약)
    const existingId = await findPostingIdByRawText(user.id, rawText);
    if (existingId) return { status: "duplicate", postingId: existingId };

    // 개수 한도에 걸린 사용자는 AI 호출(비용) 전에 안내
    if ((await countPostings(user.id)) >= POSTINGS_MAX_PER_USER) return { status: "invalid", error: postingLimitMessage() };

    const source: DraftSource = { mode, rawText, sourceToken: null };
    // 오늘 AI 한도를 다 썼으면 호출하지 않고 수동 입력으로 안내
    if (!(await consumeAiQuota(user.id)).ok) return { status: "manual", source, reason: "DAILY_LIMIT" };
    revalidatePath("/postings/new");
    const result = await analyzePosting({ kind: "text", rawText });
    return result.ok
      ? { status: "draft", source, drafts: result.drafts, similar: await findSimilarPostings(user.id, result.drafts) }
      : { status: "manual", source, reason: result.reason };
  }

  const images = await parseImages(formData);
  if (!images.ok) return { status: "invalid", error: images.error };

  const imageHash = hashImages(images.images);
  const existingId = await findPostingIdByHash(user.id, imageHash);
  if (existingId) return { status: "duplicate", postingId: existingId };

  if ((await countPostings(user.id)) >= POSTINGS_MAX_PER_USER) return { status: "invalid", error: postingLimitMessage() };

  const sourceToken = createSourceToken(user.id, imageHash);
  if (!(await consumeAiQuota(user.id)).ok) {
    return { status: "manual", source: { mode, rawText: "", sourceToken }, reason: "DAILY_LIMIT" };
  }
  revalidatePath("/postings/new");
  const result = await analyzePosting({ kind: "images", images: images.images });
  return result.ok
    ? {
        status: "draft",
        source: { mode, rawText: result.postingText ?? "", sourceToken },
        drafts: result.drafts,
        similar: await findSimilarPostings(user.id, result.drafts),
      }
    : { status: "manual", source: { mode, rawText: "", sourceToken }, reason: result.reason };
}

// ─────────────────────────────────────────────
// 2) 저장: 확인 폼(AI 결과 또는 수동 입력) → 서버 재검증 → 트랜잭션 저장
// ─────────────────────────────────────────────

export type SaveState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors; message: string }
  | { status: "duplicate"; postingId: string | null };

export async function savePostingAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  // 클라이언트가 보낸 값은 전부 다시 검증한다. user_id는 폼이 아니라 세션에서만 가져온다.
  const user = await requireUser();

  const rate = await checkRateLimit(user.id, "write");
  if (!rate.ok) return { status: "error", errors: {}, message: rateLimitMessage(rate.retryAfterSec) };

  const raw = rawTextSchema.safeParse(formText(formData, "rawText"));
  if (!raw.success) {
    return { status: "error", errors: { rawText: raw.error.issues[0]?.message }, message: "공고 원문을 확인해 주세요." };
  }

  // 이미지 입력: 서명 검증된 이미지 해시로 중복 판정. 텍스트 입력: 원문 해시.
  const token = formText(formData, "sourceToken");
  let rawHash: string | undefined;
  if (token) {
    const verified = verifySourceToken(user.id, token);
    if (!verified) {
      return { status: "error", errors: {}, message: "요청이 올바르지 않아요. 처음부터 다시 등록해 주세요." };
    }
    rawHash = verified;
  }

  const draft = parseDraftForm(formData);
  if (!draft.success) {
    return { status: "error", errors: toFieldErrors(draft.error), message: "입력값을 확인해 주세요." };
  }

  const result = await createPosting(user.id, raw.data, draft.data, rawHash);
  if (!result.ok && result.reason === "LIMIT") {
    return {
      status: "error",
      errors: {},
      message: postingLimitMessage(),
    };
  }
  if (!result.ok) return { status: "duplicate", postingId: result.postingId };
  // 저장 성공 → 상세 화면으로 (redirect는 예외로 동작하므로 try/catch 밖에서 호출)
  redirect(`/postings/${result.postingId}`);
}
