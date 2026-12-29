"use client";

import { useActionState } from "react";
import { savePostingNotesAction, type NotesState } from "@/app/actions/posting-manage";
import { buttonClass, cardClass, inputClass } from "@/components/postings/styles";
import { MEMO_MAX } from "@/lib/postings/notes";
import { submitKeepingInput } from "@/lib/submit-form";

export function NotesSection({ postingId, memo, interviewOn }: { postingId: string; memo: string | null; interviewOn: string | null }) {
  const [state, action, pending] = useActionState<NotesState, FormData>(savePostingNotesAction, { status: "idle" });

  return (
    <section className={`flex flex-col gap-3 ${cardClass}`}>
      <h2 className="text-sm font-semibold">지원 메모 · 면접 일정</h2>
      <form action={action} onSubmit={submitKeepingInput(action)} className="flex flex-col gap-3">
        <input type="hidden" name="postingId" value={postingId} />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-neutral-500">면접 일정 (날짜)</span>
          <input type="date" name="interviewOn" defaultValue={interviewOn ?? ""} className={`${inputClass} sm:max-w-48`} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-neutral-500">메모 (최대 {MEMO_MAX}자)</span>
          <textarea
            name="memo"
            rows={4}
            maxLength={MEMO_MAX}
            defaultValue={memo ?? ""}
            placeholder="지원 동기, 면접 후기, 준비할 것 등"
            className={inputClass}
          />
        </label>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "저장 중…" : "저장"}
          </button>
          {state.status === "saved" && <span className="text-sm text-emerald-700 dark:text-emerald-400">저장했어요.</span>}
          {state.status === "error" && <span className="text-sm text-red-600">{state.message}</span>}
        </div>
      </form>
    </section>
  );
}
