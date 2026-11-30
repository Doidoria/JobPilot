import { Suspense } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/auth-buttons";
import { requireUser } from "@/lib/session";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  return (
    <>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">대시보드</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {user.name ?? user.email}님, 환영합니다.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/postings/new"
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            공고 등록
          </Link>
          <SignOutButton />
        </div>
      </header>
      <section className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
        공고 목록·집계는 다음 단계에서 추가됩니다.
      </section>
    </>
  );
}
