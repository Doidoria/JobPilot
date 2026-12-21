import { POSTINGS_MAX_PER_USER } from "@/lib/limits";
import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  postingSkills,
  postings,
  skills,
  type PostingSkillKind,
  type PostingStatus,
  type SkillCategory,
} from "@/db/schema";
import type { EmploymentType, PostingDraft, WorkStyle } from "@/lib/postings/schema";
import { calcMatch, type PostingSkillInput } from "@/lib/matching";
import { companySortKey, DEFAULT_FILTER, escapeLike, sortPostings, type ListFilter } from "@/lib/postings/list-filter";
import { getOwnedLevels } from "@/server/skills/user-skills";
import { todayKst } from "@/lib/date";

// 모든 조회는 user_id 조건을 포함한다. 다른 사용자의 공고는 "없는 것"과 똑같이 취급(404).

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PostingListItem = {
  id: string;
  company: string;
  title: string;
  status: PostingStatus;
  deadline: string | null;
  location: string | null;
  workStyle: WorkStyle | null;
  createdAt: Date;
  /** 단독 필수 기술 (묶음 멤버 제외) */
  requiredSkills: string[];
  preferredCount: number;
  /** "이 중 N개" 묶음 수 */
  groupCount: number;
  /** 내 매칭률 (calcMatch, 기술 정보가 없으면 null) */
  matchPercent: number | null;
};

export const POSTING_LIST_LIMIT = POSTINGS_MAX_PER_USER;

export type PostingListResult = {
  items: PostingListItem[];
  /** 필터와 상관없는 내 공고 전체 수 (빈 상태 구분·"N개 중 M개" 표시용) */
  total: number;
  /** 내 공고 근무지의 시·도 목록 (지역 필터 선택지) */
  regions: string[];
};

/**
 * 내 공고 목록 — 필터는 SQL(WHERE user_id 포함), 매칭률은 공고 상세와 같은 calcMatch, 정렬은 매칭률 때문에 메모리에서.
 * 쿼리 수는 공고 수와 무관하게 고정(N+1 없음): 목록 1 + 기술 1 + 보유 기술 1 + 개수·지역 1
 */
export async function listPostings(
  userId: string,
  filter: ListFilter = DEFAULT_FILTER,
  today: string = todayKst(),
): Promise<PostingListResult> {
  const conds = [eq(postings.userId, userId)];
  if (filter.q) {
    const pattern = `%${escapeLike(filter.q)}%`;
    conds.push(sql`(${postings.company} ilike ${pattern} or ${postings.title} ilike ${pattern})`);
  }
  if (filter.status) conds.push(eq(postings.status, filter.status));
  if (filter.region) conds.push(sql`split_part(${postings.location}, ' ', 1) = ${filter.region}`);
  if (filter.work) conds.push(eq(postings.workStyle, filter.work));
  if (filter.deadline === "open") conds.push(sql`(${postings.deadline} is null or ${postings.deadline} >= ${today}::date)`);
  if (filter.deadline === "closed") conds.push(sql`${postings.deadline} < ${today}::date`);
  if (filter.career === "newcomer") conds.push(eq(postings.careerMin, 0));

  const [rows, skillRows, owned, [meta]] = await Promise.all([
    db
      .select({
        id: postings.id,
        company: postings.company,
        title: postings.title,
        status: postings.status,
        deadline: postings.deadline,
        location: postings.location,
        workStyle: postings.workStyle,
        createdAt: postings.createdAt,
        requiredSkills: sql<string[]>`coalesce(
          array_agg(${skills.name} order by ${skills.name}) filter (where ${postingSkills.kind} = 'REQUIRED' and ${postingSkills.groupNo} is null),
          '{}'
        )`,
        preferredCount: sql<number>`count(*) filter (where ${postingSkills.kind} = 'PREFERRED' and ${postingSkills.groupNo} is null)::int`,
        groupCount: sql<number>`count(distinct ${postingSkills.groupNo})::int`,
      })
      .from(postings)
      .leftJoin(postingSkills, eq(postingSkills.postingId, postings.id))
      .leftJoin(skills, eq(skills.id, postingSkills.skillId))
      .where(and(...conds))
      .groupBy(postings.id)
      .orderBy(desc(postings.createdAt))
      .limit(POSTING_LIST_LIMIT),
    // 매칭률용 기술 — 내 공고 전체(최대 300개)를 한 번에. 필터된 공고만 아래에서 사용
    db
      .select({
        postingId: postingSkills.postingId,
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
    db
      .select({
        total: sql<number>`count(*)::int`,
        regions: sql<string[]>`coalesce(
          array_agg(distinct split_part(${postings.location}, ' ', 1)) filter (where ${postings.location} is not null and ${postings.location} <> ''),
          '{}'
        )`,
      })
      .from(postings)
      .where(eq(postings.userId, userId)),
  ]);

  const byPosting = new Map<string, PostingSkillInput[]>();
  for (const r of skillRows) {
    const list = byPosting.get(r.postingId) ?? [];
    list.push({ id: r.id, name: r.name, kind: r.kind, groupNo: r.groupNo, groupMin: r.groupMin });
    byPosting.set(r.postingId, list);
  }
  const items = rows.map((r) => ({ ...r, matchPercent: calcMatch(byPosting.get(r.id) ?? [], owned).percent }));
  return {
    items: sortPostings(items, filter.sort),
    total: meta?.total ?? 0,
    regions: [...(meta?.regions ?? [])].sort((a, b) => a.localeCompare(b, "ko")),
  };
}

export type PostingSkillItem = {
  id: number;
  name: string;
  category: SkillCategory;
  kind: PostingSkillKind;
  groupNo: number | null;
  groupMin: number | null;
};

export type PostingDetail = {
  id: string;
  company: string;
  title: string;
  employmentType: EmploymentType | null;
  careerMin: number | null;
  careerMax: number | null;
  deadline: string | null;
  summary: string | null;
  location: string | null;
  workStyle: WorkStyle | null;
  employmentNote: string | null;
  careerNote: string | null;
  hiringSteps: string[];
  documents: string[];
  extraPreferences: string[];
  extraRequirements: string[];
  status: PostingStatus;
  memo: string | null;
  interviewOn: string | null;
  rawText: string;
  createdAt: Date;
  skills: PostingSkillItem[];
};

/** 내 공고 1건. 형식이 틀린 id·다른 사용자의 공고는 null */
export async function getPosting(userId: string, postingId: string): Promise<PostingDetail | null> {
  // uuid 형식이 아니면 DB까지 보내지 않는다 (Postgres가 형식 오류를 던지는 것도 방지)
  if (!UUID_RE.test(postingId)) return null;

  const [posting] = await db
    .select({
      id: postings.id,
      company: postings.company,
      title: postings.title,
      employmentType: postings.employmentType,
      careerMin: postings.careerMin,
      careerMax: postings.careerMax,
      deadline: postings.deadline,
      summary: postings.summary,
      location: postings.location,
      workStyle: postings.workStyle,
      employmentNote: postings.employmentNote,
      careerNote: postings.careerNote,
      hiringSteps: postings.hiringSteps,
      documents: postings.documents,
      extraPreferences: postings.extraPreferences,
      extraRequirements: postings.extraRequirements,
      status: postings.status,
      memo: postings.memo,
      interviewOn: postings.interviewOn,
      rawText: postings.rawText,
      createdAt: postings.createdAt,
    })
    .from(postings)
    .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
    .limit(1);
  if (!posting) return null;

  const skillRows = await db
    .select({
      id: skills.id,
      name: skills.name,
      category: skills.category,
      kind: postingSkills.kind,
      groupNo: postingSkills.groupNo,
      groupMin: postingSkills.groupMin,
    })
    .from(postingSkills)
    .innerJoin(skills, eq(skills.id, postingSkills.skillId))
    .where(eq(postingSkills.postingId, posting.id))
    .orderBy(asc(postingSkills.kind), asc(postingSkills.groupNo), asc(skills.name));

  return { ...posting, skills: skillRows };
}

export type SimilarPosting = { id: string; company: string; title: string; deadline: string | null };

/**
 * 이미 등록한 비슷한 공고: 포지션 이름이 같고 회사명(법인 표기 제외) 또는 마감일이 같은 공고.
 * 이미지 중복 판정은 바이트 해시라 캡처를 조금만 다르게 해도 통과하므로, 확인 폼에서 경고만 한다(저장은 막지 않음).
 */
export async function findSimilarPostings(userId: string, drafts: readonly PostingDraft[]): Promise<SimilarPosting[]> {
  const titles = [...new Set(drafts.map((d) => d.title.trim()).filter(Boolean))];
  if (titles.length === 0) return [];
  const rows = await db
    .select({ id: postings.id, company: postings.company, title: postings.title, deadline: postings.deadline })
    .from(postings)
    .where(and(eq(postings.userId, userId), inArray(postings.title, titles)))
    .limit(20);
  return rows.filter((r) =>
    drafts.some(
      (d) =>
        d.title.trim() === r.title &&
        ((d.company.trim() !== "" && companySortKey(d.company) === companySortKey(r.company)) ||
          (d.deadline !== null && d.deadline === r.deadline)),
    ),
  );
}
