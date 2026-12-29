import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export const RATE_LIMITS = {
  /** AI 호출(공고 분석·질문 생성): 분당 6회 */
  ai: { limit: 6, windowSec: 60 },
  /** 공고 저장·수정, 메모 저장, 내 기술 추가, 기술 분류: 합쳐서 분당 20회 */
  write: { limit: 20, windowSec: 60 },
} as const;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

/**
 * 고정 윈도우 속도 제한. DB 한 문장(원자적)이라 서버리스(Vercel)에서 인스턴스가 달라도, 동시 요청이 와도 한도를 넘지 않는다.
 * 메모리 기반 제한은 인스턴스마다 따로 세므로 서버리스에서는 의미가 없다.
 * 윈도우가 지났으면 같은 행을 1부터 다시 센다. 한도 초과 요청은 횟수를 올리지 않는다.
 */
export async function checkRateLimit(
  userId: string,
  bucket: RateLimitBucket,
  rule: { limit: number; windowSec: number } = RATE_LIMITS[bucket],
): Promise<RateLimitResult> {
  const expired = sql`${rateLimits.windowStart} <= now() - make_interval(secs => ${rule.windowSec})`;
  const rows = await db
    .insert(rateLimits)
    .values({ userId, bucket, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.userId, rateLimits.bucket],
      set: {
        windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
      },
      setWhere: sql`${expired} or ${rateLimits.count} < ${rule.limit}`,
    })
    .returning({ count: rateLimits.count });
  if (rows.length > 0) return { ok: true };

  const [row] = await db
    .select({
      wait: sql<number>`greatest(1, ceil(extract(epoch from (${rateLimits.windowStart} + make_interval(secs => ${rule.windowSec}) - now()))))::int`,
    })
    .from(rateLimits)
    .where(sql`${rateLimits.userId} = ${userId} and ${rateLimits.bucket} = ${bucket}`);
  return { ok: false, retryAfterSec: row?.wait ?? rule.windowSec };
}

export function rateLimitMessage(retryAfterSec: number): string {
  return `요청이 너무 빨라요. ${retryAfterSec}초 뒤에 다시 시도해 주세요.`;
}
