"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePostingAction, type UpdateState } from "@/app/actions/posting-manage";
import { DraftFields } from "@/components/postings/draft-fields";
import { buttonClass, subButtonClass } from "@/components/postings/styles";
import type { FieldErrors, PostingDraft } from "@/lib/postings/schema";
import { submitKeepingInput } from "@/lib/submit-form";

export function PostingEditForm({ postingId, initial }: { postingId: string; initial: PostingDraft }) {
  const [state, action, pending] = useActionState<UpdateState, FormData>(updatePostingAction, { status: "idle" });
  const errors: FieldErrors = state.status === "error" ? state.errors : {};

  return (
    <form action={action} onSubmit={submitKeepingInput(action)} className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <input type="hidden" name="postingId" value={postingId} />
      <DraftFields initial={initial} errors={errors} />
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      <div className="flex justify-end gap-2">
        <Link href={`/postings/${postingId}`} className={subButtonClass}>
          취소
        </Link>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>
    </form>
  );
}
