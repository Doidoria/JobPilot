import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interviewQuestions, postings } from "@/db/schema";
import { UUID_RE } from "./queries";

// 질문은 posting에 속한다. 모든 접근은 postings.user_id로 소유를 확인한다.

export async function listInterviewQuestions(userId: string, postingId: string): Promise<string[]> {
  if (!UUID_RE.test(postingId)) return [];
  const rows = await db
    .select({ question: interviewQuestions.question })
    .from(interviewQuestions)
    .innerJoin(postings, eq(postings.id, interviewQuestions.postingId))
    .where(and(eq(interviewQuestions.postingId, postingId), eq(postings.userId, userId)))
    .orderBy(asc(interviewQuestions.createdAt), asc(interviewQuestions.id));
  return rows.map((r) => r.question);
}

/** 질문을 통째로 교체한다 (트랜잭션). 소유가 확인된 공고에만 저장. */
export async function replaceInterviewQuestions(
  userId: string,
  postingId: string,
  questions: string[],
): Promise<{ ok: true } | { ok: false; reason: "NOT_FOUND" }> {
  if (!UUID_RE.test(postingId)) return { ok: false, reason: "NOT_FOUND" };

  return db.transaction(async (tx) => {
    const [owned] = await tx
      .select({ id: postings.id })
      .from(postings)
      .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
      .limit(1);
    if (!owned) return { ok: false, reason: "NOT_FOUND" } as const;

    await tx.delete(interviewQuestions).where(eq(interviewQuestions.postingId, postingId));
    // 같은 시각이면 표시 순서가 흔들리므로 1ms씩 어긋나게 저장한다
    const base = Date.now();
    await tx
      .insert(interviewQuestions)
      .values(questions.map((question, i) => ({ postingId, question, createdAt: new Date(base + i) })));
    return { ok: true } as const;
  });
}
