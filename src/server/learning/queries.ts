import "server-only";
import { and, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { postingSkills, postings, skills } from "@/db/schema";
import { rankLearning, type LearningResult } from "@/lib/learning";
import type { PostingSkillInput } from "@/lib/matching";
import { getOwnedLevels } from "@/server/skills/user-skills";

// user_id 조건 필수. 불합격 공고는 대시보드 평균 매칭률과 같이 제외한다.
export async function getLearningPriority(userId: string): Promise<LearningResult & { postingCount: number }> {
  const [rows, owned] = await Promise.all([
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
      .where(and(eq(postings.userId, userId), notInArray(postings.status, ["REJECTED"]))),
    getOwnedLevels(userId),
  ]);

  const byPosting = new Map<string, PostingSkillInput[]>();
  for (const r of rows) {
    const list = byPosting.get(r.postingId) ?? [];
    list.push({ id: r.id, name: r.name, kind: r.kind, groupNo: r.groupNo, groupMin: r.groupMin });
    byPosting.set(r.postingId, list);
  }
  return { ...rankLearning([...byPosting.values()], owned), postingCount: byPosting.size };
}
