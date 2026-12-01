import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { skills, type SkillCategory } from "@/db/schema";

// 기술 사전은 모든 사용자가 공유한다. 한 사용자가 남의 분류를 마음대로 바꾸지 못하도록
//  1) 아직 ETC(자동 추가된) 기술만 바꿀 수 있고(시드 사전의 분류는 보호),
//  2) 내 보유 기술이나 내 공고에서 쓰는 기술만 대상이다.
// 두 조건을 UPDATE 한 문장의 WHERE에 넣어 확인과 변경 사이의 틈이 없다.

const usedByUser = (userId: string) => sql`(
  exists (select 1 from user_skills us where us.user_id = ${userId} and us.skill_id = ${skills.id})
  or exists (
    select 1 from posting_skills ps join postings p on p.id = ps.posting_id
    where p.user_id = ${userId} and ps.skill_id = ${skills.id}
  )
)`;

export type EtcSkill = { skillId: number; name: string };

/** 내가 쓰는 ETC 기술 목록 */
export async function listMyEtcSkills(userId: string): Promise<EtcSkill[]> {
  return db
    .select({ skillId: skills.id, name: skills.name })
    .from(skills)
    .where(and(eq(skills.category, "ETC"), usedByUser(userId)))
    .orderBy(asc(skills.name));
}

export type CategorizeResult = { ok: true } | { ok: false; reason: "NOT_ALLOWED" };

export async function categorizeEtcSkill(userId: string, skillId: number, category: Exclude<SkillCategory, "ETC">): Promise<CategorizeResult> {
  const updated = await db
    .update(skills)
    .set({ category })
    .where(and(eq(skills.id, skillId), eq(skills.category, "ETC"), usedByUser(userId)))
    .returning({ id: skills.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "NOT_ALLOWED" };
}
