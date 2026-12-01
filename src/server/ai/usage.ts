import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage } from "@/db/schema";
import { env } from "@/lib/env";
import { todayKst } from "@/lib/date";

export type QuotaResult = { ok: true; used: number; limit: number } | { ok: false; limit: number };

/** 오늘 사용 횟수 (표시용, 증가시키지 않는다) */
export async function getAiUsage(
  userId: string,
  limit: number = env.DAILY_AI_LIMIT,
  today: string = todayKst(),
): Promise<{ used: number; limit: number; remaining: number }> {
  const [row] = await db
    .select({ count: aiUsage.count })
    .from(aiUsage)
    .where(and(eq(aiUsage.userId, userId), eq(aiUsage.date, today)));
  const used = row?.count ?? 0;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

/**
 * 오늘(KST) AI 호출 1회분을 확보한다. OpenAI를 부르기 직전에 호출한다.
 * INSERT ... ON CONFLICT DO UPDATE ... WHERE count < 한도 한 문장이라 동시에 여러 요청이 와도 한도를 넘지 않는다.
 * (확인 후 증가하는 두 단계로 하면 경쟁 상태에서 한도가 뚫린다.)
 * 중복 공고(AI 생략)·입력 검증 실패처럼 AI를 부르지 않는 경로는 호출하지 않는다.
 */
export async function consumeAiQuota(
  userId: string,
  limit: number = env.DAILY_AI_LIMIT,
  today: string = todayKst(),
): Promise<QuotaResult> {
  const rows = await db
    .insert(aiUsage)
    .values({ userId, date: today, count: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.date],
      set: { count: sql`${aiUsage.count} + 1` },
      setWhere: sql`${aiUsage.count} < ${limit}`,
    })
    .returning({ count: aiUsage.count });

  return rows.length > 0 ? { ok: true, used: rows[0].count, limit } : { ok: false, limit };
}
