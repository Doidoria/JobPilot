"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notesSchema } from "@/lib/postings/notes";
import { isPostingStatus } from "@/lib/postings/format";
import { toFieldErrors, type FieldErrors } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { formText, parseDraftForm } from "@/server/postings/draft-form";
import { checkRateLimit, rateLimitMessage } from "@/server/rate-limit";
import { deletePosting, setPostingNotes, setPostingStatus, updatePosting } from "@/server/postings/manage-posting";

// postingId는 폼에서 받지만 신뢰하지 않는다. 소유 여부는 서버가 세션의 user_id로 다시 확인한다.

export type UpdateState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors; message: string };

export async function updatePostingAction(_prev: UpdateState, formData: FormData): Promise<UpdateState> {
  const user = await requireUser();
  // 수정도 공유 기술 사전에 새 기술을 추가할 수 있어 등록과 같은 한도를 쓴다
  const rate = await checkRateLimit(user.id, "write");
  if (!rate.ok) return { status: "error", errors: {}, message: rateLimitMessage(rate.retryAfterSec) };
  const postingId = formText(formData, "postingId");

  const draft = parseDraftForm(formData);
  if (!draft.success) {
    return { status: "error", errors: toFieldErrors(draft.error), message: "입력값을 확인해 주세요." };
  }

  const result = await updatePosting(user.id, postingId, draft.data);
  if (!result.ok) {
    return { status: "error", errors: {}, message: "공고를 찾을 수 없어요. 이미 삭제됐을 수 있어요." };
  }
  redirect(`/postings/${postingId}`);
}

export type DeleteState = { status: "idle" } | { status: "error"; message: string };

export async function deletePostingAction(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const user = await requireUser();

  const result = await deletePosting(user.id, formText(formData, "postingId"));
  if (!result.ok) {
    return { status: "error", message: "공고를 찾을 수 없어요. 이미 삭제됐을 수 있어요." };
  }
  redirect("/postings");
}

export type NotesState = { status: "idle" } | { status: "saved" } | { status: "error"; message: string };

/** 지원 메모·면접 일정 저장 */
export async function savePostingNotesAction(_prev: NotesState, formData: FormData): Promise<NotesState> {
  const user = await requireUser();
  const rate = await checkRateLimit(user.id, "write");
  if (!rate.ok) return { status: "error", message: rateLimitMessage(rate.retryAfterSec) };

  const parsed = notesSchema.safeParse({ memo: formText(formData, "memo"), interviewOn: formText(formData, "interviewOn") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "입력을 확인해 주세요." };

  const postingId = formText(formData, "postingId");
  const result = await setPostingNotes(user.id, postingId, parsed.data);
  if (!result.ok) return { status: "error", message: "공고를 찾을 수 없어요. 이미 삭제됐을 수 있어요." };

  revalidatePath(`/postings/${postingId}`);
  revalidatePath("/dashboard");
  return { status: "saved" };
}

export type StatusResult = { ok: true } | { ok: false; message: string };

/** 칸반에서 지원 상태 변경. 값은 모두 서버에서 다시 검증한다. */
export async function changePostingStatusAction(postingId: string, status: string): Promise<StatusResult> {
  const user = await requireUser();
  if (!isPostingStatus(status)) return { ok: false, message: "올바르지 않은 상태예요." };

  const result = await setPostingStatus(user.id, postingId, status);
  return result.ok ? { ok: true } : { ok: false, message: "공고를 찾을 수 없어요." };
}
