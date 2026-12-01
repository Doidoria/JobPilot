import { requireUser } from "@/lib/session";
import { getAiUsage } from "@/server/ai/usage";

// Server Component: 세션 읽기가 있으므로 Suspense 안에서 쓴다.
export async function AiUsageNote() {
  const user = await requireUser();
  const { used, limit, remaining } = await getAiUsage(user.id);
  return (
    <p className={`text-xs ${remaining === 0 ? "text-red-600" : "text-neutral-500"}`} data-testid="ai-usage">
      오늘 AI 사용 {used}/{limit}회 · 남은 횟수 {remaining}회 (공고 분석·면접 질문 합산, 매일 0시 초기화)
    </p>
  );
}
