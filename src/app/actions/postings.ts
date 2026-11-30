"use server";

import {
  EMPLOYMENT_TYPES,
  postingDraftSchema,
  rawTextSchema,
  splitSkills,
  toFieldErrors,
  type EmploymentType,
  type FieldErrors,
  type PostingDraft,
} from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { analyzePosting, type AnalyzeFailureReason } from "@/server/ai/analyze-posting";
import { createPosting, findPostingIdByRawText } from "@/server/postings/create-posting";

// ─────────────────────────────────────────────
// 1) 분석: 원문 → (중복이면 AI 생략) → AI 구조화 결과 또는 수동 입력 안내
// ─────────────────────────────────────────────

export type AnalyzeState =
  | { status: "idle" }
  | { status: "invalid"; rawText: string; error: string }
  | { status: "duplicate"; rawText: string; postingId: string }
  | { status: "draft"; rawText: string; draft: PostingDraft }
  | { status: "manual"; rawText: string; reason: AnalyzeFailureReason };

export async function analyzePostingAction(_prev: AnalyzeState, formData: FormData): Promise<AnalyzeState> {
  const user = await requireUser();

  const input = String(formData.get("rawText") ?? "");
  const parsed = rawTextSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "invalid", rawText: input, error: parsed.error.issues[0]?.message ?? "입력을 확인해 주세요." };
  }
  const rawText = parsed.data;

  // 같은 원문은 다시 분석하지 않는다 (비용 절약)
  const existingId = await findPostingIdByRawText(user.id, rawText);
  if (existingId) return { status: "duplicate", rawText, postingId: existingId };

  const result = await analyzePosting(rawText);
  if (result.ok) return { status: "draft", rawText, draft: result.draft };
  return { status: "manual", rawText, reason: result.reason };
}

// ─────────────────────────────────────────────
// 2) 저장: 확인 폼(AI 결과 또는 수동 입력) → 서버 재검증 → 트랜잭션 저장
// ─────────────────────────────────────────────

export type SaveState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors; message: string }
  | { status: "duplicate"; postingId: string | null }
  | { status: "saved"; postingId: string };

function text(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function optionalInt(value: string): number | null {
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : Number.NaN; // NaN → zod에서 "정수" 오류
}

function optionalEmploymentType(value: string): EmploymentType | null {
  return (EMPLOYMENT_TYPES as readonly string[]).includes(value) ? (value as EmploymentType) : null;
}

export async function savePostingAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  // 클라이언트가 보낸 값은 전부 다시 검증한다. user_id는 폼이 아니라 세션에서만 가져온다.
  const user = await requireUser();

  const raw = rawTextSchema.safeParse(text(formData, "rawText"));
  if (!raw.success) {
    return { status: "error", errors: { rawText: raw.error.issues[0]?.message }, message: "원문을 확인해 주세요." };
  }

  const draft = postingDraftSchema.safeParse({
    company: text(formData, "company"),
    title: text(formData, "title"),
    employmentType: optionalEmploymentType(text(formData, "employmentType")),
    careerMin: optionalInt(text(formData, "careerMin")),
    careerMax: optionalInt(text(formData, "careerMax")),
    deadline: text(formData, "deadline") || null,
    summary: text(formData, "summary") || null,
    requiredSkills: splitSkills(text(formData, "requiredSkills")),
    preferredSkills: splitSkills(text(formData, "preferredSkills")),
  });
  if (!draft.success) {
    return { status: "error", errors: toFieldErrors(draft.error), message: "입력값을 확인해 주세요." };
  }

  const result = await createPosting(user.id, raw.data, draft.data);
  if (result.ok) return { status: "saved", postingId: result.postingId };
  return { status: "duplicate", postingId: result.postingId };
}
