"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { checkRateLimit, rateLimitMessage } from "@/server/rate-limit";
import { consumeAiQuota } from "@/server/ai/usage";
import { generateInterviewQuestions } from "@/server/ai/interview-questions";
import { getPosting } from "@/server/postings/queries";
import { replaceInterviewQuestions } from "@/server/postings/interview-questions";

export type GenerateQuestionsState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "error"; message: string };

const MESSAGES = {
  QUOTA: "AI 사용 한도에 도달했어요. 잠시 후 다시 시도해 주세요.",
  AUTH: "AI 설정(API 키)에 문제가 있어요.",
  UNAVAILABLE: "AI 요청에 실패했어요. 잠시 후 다시 시도해 주세요.",
  INVALID_OUTPUT: "AI가 질문을 제대로 만들지 못했어요. 다시 시도해 주세요.",
} as const;

export async function generateInterviewQuestionsAction(
  _prev: GenerateQuestionsState,
  formData: FormData,
): Promise<GenerateQuestionsState> {
  const user = await requireUser();
  const rate = await checkRateLimit(user.id, "ai");
  if (!rate.ok) return { status: "error", message: rateLimitMessage(rate.retryAfterSec) };
  const rawId = formData.get("postingId");
  const postingId = typeof rawId === "string" ? rawId : "";

  // 소유 확인: 내 공고가 아니면 AI를 호출하지 않는다 (비용·정보 노출 방지)
  const posting = await getPosting(user.id, postingId);
  if (!posting) return { status: "error", message: "공고를 찾을 수 없어요." };

  const quota = await consumeAiQuota(user.id);
  if (!quota.ok) {
    return { status: "error", message: `오늘 AI 사용 한도(${quota.limit}회)를 모두 썼어요. 내일 다시 시도해 주세요.` };
  }

  revalidatePath(`/postings/${posting.id}`); // "남은 횟수" 표시 갱신 (실패해도 횟수는 차감됨)
  const result = await generateInterviewQuestions(posting);
  // 실패하면 기존 질문은 그대로 둔다
  if (!result.ok) return { status: "error", message: MESSAGES[result.reason] };

  const saved = await replaceInterviewQuestions(user.id, posting.id, result.questions);
  if (!saved.ok) return { status: "error", message: "공고를 찾을 수 없어요." };

  revalidatePath(`/postings/${posting.id}`);
  return { status: "ok" };
}
