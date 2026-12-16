"use client";

import { useActionState, useState } from "react";
import { deletePostingAction, type DeleteState } from "@/app/actions/posting-manage";
import { dangerButtonClass, subButtonClass } from "@/components/postings/styles";

/** 실수 방지를 위해 2단계 확인: [삭제] → [정말 삭제 / 취소] */
export function DeleteButton({ postingId }: { postingId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deletePostingAction, { status: "idle" });

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={dangerButtonClass}>
        삭제
      </button>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="postingId" value={postingId} />
      <span className="text-sm text-red-600">이 공고를 삭제할까요? 되돌릴 수 없어요.</span>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 sm:min-h-10"
      >
        {pending ? "삭제 중…" : "정말 삭제"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={subButtonClass}>
        취소
      </button>
      {state.status === "error" && <p className="w-full text-sm text-red-600">{state.message}</p>}
    </form>
  );
}
