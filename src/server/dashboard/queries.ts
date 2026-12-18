import "server-only";
import { and, asc, count, desc, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { postingSkills, postings, skills, type PostingStatus } from "@/db/schema";
import { calcMatch, rankMissing, type PostingSkillInput } from "@/lib/matching";
import { getOwnedLevels } from "@/server/skills/user-skills";

// 대시보드 집계 — 모든 쿼리에 user_id 조건. 개수·빈도는 DB(GROUP BY)에서, 매칭률·부족 기술은 묶음 규칙이 필요해 공고 상세와 같은 lib 함수로 계산한다.

export type StatusCounts = Record<PostingStatus, number>;
export type DemandItem = { skillId: number; name: string; postings: number; required: number; owned: boolean };
export type MissingItem = { skillId: number; name: string; postings: number; required: number; score: number };
// required: 단독 필수로 요구한 공고 수 ("이 중 N개" 묶음 멤버는 세지 않음)
export type UpcomingInterview = { id: string; company: string; title: string; interviewOn: string };
export const INTERVIEW_DAYS = 7;
export type UrgentPosting = { id: string; company: string; title: string; deadline: string };

export type DashboardData = {
  totalPostings: number;
  statusCounts: StatusCounts;
  avgMatchPercent: number | null;
  demandTop: DemandItem[];
  missingTop: MissingItem[];
  urgent: UrgentPosting[];
  /** 앞으로 7일 안의 면접 일정(불합격·최종 합격 제외) */
  interviews: UpcomingInterview[];
};

export const DEMAND_LIMIT = 10;
export const MISSING_LIMIT = 5;
export const URGENT_DAYS = 3;

const EMPTY_COUNTS: StatusCounts = {
  INTERESTED: 0,
  APPLIED: 0,
  DOCUMENT_PASSED: 0,
  INTERVIEW: 0,
  ACCEPTED: 0,
  REJECTED: 0,
};

export async function getDashboardData(userId: string, today: string): Promise<DashboardData> {
  const postingsCount = sql<number>`count(*)::int`;
  const requiredCount = sql<number>`(count(*) filter (where ${postingSkills.kind} = 'REQUIRED' and ${postingSkills.groupNo} is null))::int`;

  const [statusRows, demandRows, urgent, interviews, perPosting, owned] = await Promise.all([
    // 상태별 개수
    db
      .select({ status: postings.status, n: count() })
      .from(postings)
      .where(eq(postings.userId, userId))
      .groupBy(postings.status),

    // 기술 요구 빈도 Top 10
    db
      .select({ skillId: skills.id, name: skills.name, postings: postingsCount, required: requiredCount })
      .from(postingSkills)
      .innerJoin(postings, eq(postings.id, postingSkills.postingId))
      .innerJoin(skills, eq(skills.id, postingSkills.skillId))
      .where(eq(postings.userId, userId))
      .groupBy(skills.id)
      .orderBy(desc(postingsCount), asc(skills.name))
      .limit(DEMAND_LIMIT),

    // 마감 임박 — 아직 지원하지 않은(관심) 공고 중 오늘~D-3
    db
      .select({ id: postings.id, company: postings.company, title: postings.title, deadline: postings.deadline })
      .from(postings)
      .where(
        and(
          eq(postings.userId, userId),
          eq(postings.status, "INTERESTED"),
          sql`${postings.deadline} between ${today}::date and ${today}::date + ${sql.raw(String(URGENT_DAYS))}`,
        ),
      )
      .orderBy(asc(postings.deadline), asc(postings.company)),

    // 면접 일정 임박 — 오늘~7일 이내, 진행 중인 공고만
    db
      .select({ id: postings.id, company: postings.company, title: postings.title, interviewOn: postings.interviewOn })
      .from(postings)
      .where(
        and(
          eq(postings.userId, userId),
          notInArray(postings.status, ["REJECTED", "ACCEPTED"]),
          sql`${postings.interviewOn} between ${today}::date and ${today}::date + ${sql.raw(String(INTERVIEW_DAYS))}`,
        ),
      )
      .orderBy(asc(postings.interviewOn), asc(postings.company)),

    // 공고별 기술 — 평균 매칭률(불합격 제외)과 부족 기술(전체)을 calcMatch와 같은 묶음 규칙으로 계산
    db
      .select({
        postingId: postingSkills.postingId,
        status: postings.status,
        id: skills.id,
        name: skills.name,
        kind: postingSkills.kind,
        groupNo: postingSkills.groupNo,
        groupMin: postingSkills.groupMin,
      })
      .from(postingSkills)
      .innerJoin(postings, eq(postings.id, postingSkills.postingId))
      .innerJoin(skills, eq(skills.id, postingSkills.skillId))
      .where(eq(postings.userId, userId)),

    getOwnedLevels(userId),
  ]);

  const statusCounts: StatusCounts = { ...EMPTY_COUNTS };
  let total = 0;
  for (const r of statusRows) {
    statusCounts[r.status] = r.n;
    total += r.n;
  }

  const byPosting = new Map<string, { rejected: boolean; skills: PostingSkillInput[] }>();
  for (const r of perPosting) {
    const entry = byPosting.get(r.postingId) ?? { rejected: r.status === "REJECTED", skills: [] };
    entry.skills.push({ id: r.id, name: r.name, kind: r.kind, groupNo: r.groupNo, groupMin: r.groupMin });
    byPosting.set(r.postingId, entry);
  }
  const percents: number[] = [];
  for (const entry of byPosting.values()) {
    if (entry.rejected) continue;
    const p = calcMatch(entry.skills, owned).percent;
    if (p !== null) percents.push(p);
  }
  // 부족 기술 Top 5 — 내가 갖지 않은 기술의 가중 빈도(필수 3·우대 1, 묶음은 남은 필요 개수만큼 나눠서). 예전과 같이 전체 공고 기준
  const missingTop = rankMissing(
    [...byPosting.values()].map((e) => e.skills),
    owned,
    MISSING_LIMIT,
  );
  const avgMatchPercent = percents.length === 0 ? null : Math.round(percents.reduce((a, b) => a + b, 0) / percents.length);

  return {
    totalPostings: total,
    statusCounts,
    avgMatchPercent,
    demandTop: demandRows.map((r) => ({ ...r, owned: owned.has(r.skillId) })),
    missingTop,
    interviews: interviews.flatMap((i) => (i.interviewOn ? [{ ...i, interviewOn: i.interviewOn }] : [])),
    urgent: urgent.flatMap((u) => (u.deadline ? [{ ...u, deadline: u.deadline }] : [])),
  };
}
