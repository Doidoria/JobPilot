import { POSTINGS_MAX_PER_USER } from "@/lib/limits";
import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  postingSkills,
  postings,
  skills,
  type PostingSkillKind,
  type PostingStatus,
  type SkillCategory,
} from "@/db/schema";
import type { EmploymentType, WorkStyle } from "@/lib/postings/schema";

// 모든 조회는 user_id 조건을 포함한다. 다른 사용자의 공고는 "없는 것"과 똑같이 취급(404).

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PostingListItem = {
  id: string;
  company: string;
  title: string;
  status: PostingStatus;
  deadline: string | null;
  createdAt: Date;
  /** 단독 필수 기술 (묶음 멤버 제외) */
  requiredSkills: string[];
  preferredCount: number;
  /** "이 중 N개" 묶음 수 */
  groupCount: number;
};

export const POSTING_LIST_LIMIT = POSTINGS_MAX_PER_USER;

/** 내 공고 목록 + 필수 기술 — 공고마다 추가 쿼리를 보내지 않도록(N+1 방지) 한 번에 집계 */
export async function listPostings(userId: string): Promise<PostingListItem[]> {
  return db
    .select({
      id: postings.id,
      company: postings.company,
      title: postings.title,
      status: postings.status,
      deadline: postings.deadline,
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
    .where(eq(postings.userId, userId))
    .groupBy(postings.id)
    .orderBy(desc(postings.createdAt))
    .limit(POSTING_LIST_LIMIT);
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
