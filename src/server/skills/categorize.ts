import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { skills, type SkillCategory } from "@/db/schema";

// 기술 사전은 모든 사용자가 공유한다. 한 사용자의 변경이 다른 사용자 화면에 영향을 주지 않도록
//  1) 아직 ETC(자동 추가된) 기술만 바꿀 수 있고(시드 사전의 분류는 보호),
//  2) 내가 쓰는(보유 기술·내 공고) 기술이어야 하며,
//  3) 다른 사용자가 쓰는 기술은 바꿀 수 없다(내 화면에만 영향이 가는 기술만).
// 세 조건을 UPDATE 한 문장의 WHERE에 넣어 확인과 변경 사이의 틈이 없다.
// (이름이 같은 기술을 다른 사용자가 나중에 쓰기 시작하면 그때부터는 이미 바뀐 값을 보게 된다 — 분류는 표시용이라 허용.)

const usedByUser = (userId: string) => sql`(
  exists (select 1 from user_skills us where us.user_id = ${userId} and us.skill_id = ${skills.id})
  or exists (
    select 1 from posting_skills ps join postings p on p.id = ps.posting_id
    where p.user_id = ${userId} and ps.skill_id = ${skills.id}
  )
)`;

const usedByOthers = (userId: string) => sql`(
  exists (select 1 from user_skills us where us.user_id <> ${userId} and us.skill_id = ${skills.id})
  or exists (
    select 1 from posting_skills ps join postings p on p.id = ps.posting_id
    where p.user_id <> ${userId} and ps.skill_id = ${skills.id}
  )
)`;

export type EtcSkill = { skillId: number; name: string };

/** 내가 정리할 수 있는 ETC 기술 목록 (나만 쓰는 기술) */
export async function listMyEtcSkills(userId: string): Promise<EtcSkill[]> {
  return db
    .select({ skillId: skills.id, name: skills.name })
    .from(skills)
    .where(and(eq(skills.category, "ETC"), usedByUser(userId), sql`not ${usedByOthers(userId)}`))
    .orderBy(asc(skills.name));
}

export type CategorizeResult = { ok: true } | { ok: false; reason: "NOT_ALLOWED" };

export async function categorizeEtcSkill(userId: string, skillId: number, category: Exclude<SkillCategory, "ETC">): Promise<CategorizeResult> {
  const updated = await db
    .update(skills)
    .set({ category })
    .where(and(eq(skills.id, skillId), eq(skills.category, "ETC"), usedByUser(userId), sql`not ${usedByOthers(userId)}`))
    .returning({ id: skills.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "NOT_ALLOWED" };
}
