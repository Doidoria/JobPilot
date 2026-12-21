import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { skills, userSkills, type SkillCategory } from "@/db/schema";
import { impliedLevels } from "@/lib/skills/implied";
import { normalizeSkillKey } from "@/lib/skills/normalize";
import { resolveSkillIds } from "@/server/postings/create-posting";

// 모든 쿼리는 user_id 조건을 포함한다.

export const USER_SKILLS_MAX = 100;

export type UserSkillItem = { skillId: number; name: string; category: SkillCategory; level: number };

export async function listUserSkills(userId: string): Promise<UserSkillItem[]> {
  return db
    .select({ skillId: skills.id, name: skills.name, category: skills.category, level: userSkills.level })
    .from(userSkills)
    .innerJoin(skills, eq(skills.id, userSkills.skillId))
    .where(eq(userSkills.userId, userId))
    .orderBy(desc(userSkills.level), asc(skills.name));
}

/**
 * skill_id → 레벨 (매칭률 계산용). 상위 기술 인정(Spring Boot → Spring 등)을 더한다.
 * 내 기술 목록(listUserSkills)은 그대로이고, 계산할 때만 인정한다.
 */
export async function getOwnedLevels(userId: string): Promise<Map<number, number>> {
  const rows = await db
    .select({ skillId: userSkills.skillId, name: skills.name, level: userSkills.level })
    .from(userSkills)
    .innerJoin(skills, eq(skills.id, userSkills.skillId))
    .where(eq(userSkills.userId, userId));
  const owned = new Map(rows.map((r) => [r.skillId, r.level]));
  const implied = impliedLevels(rows);
  if (implied.size > 0) {
    const impliedRows = await db
      .select({ id: skills.id, name: skills.name })
      .from(skills)
      .where(inArray(skills.name, [...implied.keys()]));
    for (const r of impliedRows) owned.set(r.id, implied.get(r.name) ?? 1);
  }
  return owned;
}

/** 입력 자동완성용 기술 사전 이름 */
export async function listSkillNames(): Promise<string[]> {
  const rows = await db.select({ name: skills.name }).from(skills).orderBy(asc(skills.name));
  return rows.map((r) => r.name);
}

export type AddSkillResult = { ok: true } | { ok: false; reason: "INVALID_NAME" | "LIMIT" };

/** 이름(별칭 가능)으로 보유 기술 추가·레벨 변경. 사전에 없으면 ETC로 추가된다. */
export async function upsertUserSkill(userId: string, name: string, level: number): Promise<AddSkillResult> {
  if (!normalizeSkillKey(name)) return { ok: false, reason: "INVALID_NAME" };

  return db.transaction(async (tx): Promise<AddSkillResult> => {
    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(userSkills)
      .where(eq(userSkills.userId, userId));

    const skillId = (await resolveSkillIds(tx, [name])).get(name);
    if (skillId === undefined) return { ok: false, reason: "INVALID_NAME" };

    // 이미 가진 기술의 레벨 변경은 한도와 무관
    const [existing] = await tx
      .select({ skillId: userSkills.skillId })
      .from(userSkills)
      .where(and(eq(userSkills.userId, userId), eq(userSkills.skillId, skillId)))
      .limit(1);
    if (!existing && count >= USER_SKILLS_MAX) return { ok: false, reason: "LIMIT" };

    await tx
      .insert(userSkills)
      .values({ userId, skillId, level })
      .onConflictDoUpdate({ target: [userSkills.userId, userSkills.skillId], set: { level } });
    return { ok: true };
  });
}

/** 레벨 변경 — 내 보유 기술만 (없으면 false) */
export async function setUserSkillLevel(userId: string, skillId: number, level: number): Promise<boolean> {
  const updated = await db
    .update(userSkills)
    .set({ level })
    .where(and(eq(userSkills.userId, userId), eq(userSkills.skillId, skillId)))
    .returning({ skillId: userSkills.skillId });
  return updated.length > 0;
}

export async function removeUserSkill(userId: string, skillId: number): Promise<boolean> {
  const deleted = await db
    .delete(userSkills)
    .where(and(eq(userSkills.userId, userId), eq(userSkills.skillId, skillId)))
    .returning({ skillId: userSkills.skillId });
  return deleted.length > 0;
}
