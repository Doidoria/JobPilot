import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { postingSkills, postings } from "@/db/schema";
import type { PostingStatus } from "@/db/schema";
import type { PostingNotes } from "@/lib/postings/notes";
import type { PostingDraft } from "@/lib/postings/schema";
import { insertPostingSkills } from "./create-posting";
import { UUID_RE } from "./queries";

// 수정·삭제는 모두 WHERE id AND user_id 한 번으로 소유를 확인한다.
// 다른 사용자의 공고·잘못된 id·없는 공고는 같은 결과(NOT_FOUND)로 돌려준다.

export type ManageResult = { ok: true } | { ok: false; reason: "NOT_FOUND" };

/**
 * 공고 정보와 기술을 교체한다 (트랜잭션). 원문(raw_text)·해시·지원 상태는 건드리지 않는다.
 * 원문 해시를 유지해야 같은 공고를 다시 붙여넣었을 때 중복으로 걸러진다.
 */
export async function updatePosting(userId: string, postingId: string, draft: PostingDraft): Promise<ManageResult> {
  if (!UUID_RE.test(postingId)) return { ok: false, reason: "NOT_FOUND" };

  return db.transaction(async (tx): Promise<ManageResult> => {
    const updated = await tx
      .update(postings)
      .set({
        company: draft.company,
        title: draft.title,
        employmentType: draft.employmentType,
        careerMin: draft.careerMin,
        careerMax: draft.careerMax,
        deadline: draft.deadline,
        summary: draft.summary,
      })
      .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
      .returning({ id: postings.id });
    if (updated.length === 0) return { ok: false, reason: "NOT_FOUND" };

    // 소유가 확인된 뒤에만 기술을 교체한다
    await tx.delete(postingSkills).where(eq(postingSkills.postingId, postingId));
    await insertPostingSkills(tx, postingId, draft);
    return { ok: true };
  });
}

/** 공고 삭제. posting_skills·interview_questions는 FK cascade로 함께 지워진다. */
export async function deletePosting(userId: string, postingId: string): Promise<ManageResult> {
  if (!UUID_RE.test(postingId)) return { ok: false, reason: "NOT_FOUND" };

  const deleted = await db
    .delete(postings)
    .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
    .returning({ id: postings.id });
  return deleted.length > 0 ? { ok: true } : { ok: false, reason: "NOT_FOUND" };
}

/** 지원 메모·면접 일정 저장. 소유 확인은 UPDATE 조건에 포함. */
export async function setPostingNotes(userId: string, postingId: string, notes: PostingNotes): Promise<ManageResult> {
  if (!UUID_RE.test(postingId)) return { ok: false, reason: "NOT_FOUND" };

  const updated = await db
    .update(postings)
    .set({ memo: notes.memo, interviewOn: notes.interviewOn })
    .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
    .returning({ id: postings.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "NOT_FOUND" };
}

/** 지원 상태 변경. 소유 확인은 UPDATE 조건에 포함. */
export async function setPostingStatus(userId: string, postingId: string, status: PostingStatus): Promise<ManageResult> {
  if (!UUID_RE.test(postingId)) return { ok: false, reason: "NOT_FOUND" };

  const updated = await db
    .update(postings)
    .set({ status })
    .where(and(eq(postings.id, postingId), eq(postings.userId, userId)))
    .returning({ id: postings.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "NOT_FOUND" };
}
