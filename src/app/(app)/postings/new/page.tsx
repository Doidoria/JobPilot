import { Suspense } from "react";
import { BackLink, PageHeader } from "@/components/shell/page-header";
import { AiUsageNote } from "@/components/ai-usage-note";
import { requireUser } from "@/lib/session";
import { PostingCreateForm } from "./posting-create-form";

// AI 호출(이미지 분석은 출력이 길다)이 Vercel 기본 함수 시간보다 오래 걸릴 수 있어 늘린다. OpenAI 타임아웃은 45초
export const maxDuration = 60;

export default function NewPostingPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <BackLink href="/postings">내 공고</BackLink>
      <PageHeader title="공고 등록" />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <AuthedForm />
      </Suspense>
    </main>
  );
}

async function AuthedForm() {
  // 비로그인 사용자는 폼 자체를 보지 못한다. (Server Action에서도 다시 확인)
  await requireUser("/postings/new");
  return (
    <>
      <AiUsageNote />
      <PostingCreateForm />
    </>
  );
}
