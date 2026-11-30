import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { PostingCreateForm } from "./posting-create-form";

export default function NewPostingPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">공고 등록</h1>
        <Link href="/dashboard" className="text-sm text-neutral-600 underline dark:text-neutral-400">
          대시보드
        </Link>
      </header>
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <AuthedForm />
      </Suspense>
    </main>
  );
}

async function AuthedForm() {
  // 비로그인 사용자는 폼 자체를 보지 못한다. (Server Action에서도 다시 확인)
  await requireUser();
  return <PostingCreateForm />;
}
