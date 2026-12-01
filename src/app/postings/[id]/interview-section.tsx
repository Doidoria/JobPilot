"use client";

import { useActionState } from "react";
import { generateInterviewQuestionsAction, type GenerateQuestionsState } from "@/app/actions/interview";
import { subButtonClass } from "@/components/postings/styles";

export function InterviewSection({ postingId, questions }: { postingId: string; questions: string[] }) {
  const [state, action, pending] = useActionState<GenerateQuestionsState, FormData>(generateInterviewQuestionsAction, {
    status: "idle",
  });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">예상 면접 질문</h2>
        <form action={action}>
          <input type="hidden" name="postingId" value={postingId} />
          <button type="submit" disabled={pending} className={subButtonClass}>
            {pending ? "생성 중…" : questions.length > 0 ? "다시 생성" : "질문 생성"}
          </button>
        </form>
      </div>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      {questions.length === 0 ? (
        <p className="text-sm text-neutral-500">버튼을 누르면 AI가 이 공고에 맞는 질문 5개를 만들어요.</p>
      ) : (
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm" data-testid="interview-questions">
          {questions.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ol>
      )}
    </section>
  );
}
