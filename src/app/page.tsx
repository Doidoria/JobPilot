import { Suspense } from "react";
import Link from "next/link";
import { SignInButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/session";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-16 sm:px-6 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight">JobPilot</h1>
      <p className="text-lg text-neutral-600 dark:text-neutral-400">
        채용공고를 붙여넣으면 AI가 구조화해 저장하고, 공고가 쌓일수록 무엇을 공부해야
        하는지 숫자로 보여주는 개인용 취업 트래커.
      </p>
      {/* 세션(쿠키) 읽기는 Suspense 안에서만 — 나머지는 정적 셸로 프리렌더 */}
      <Suspense fallback={<div className="h-9" />}>
        <HomeCta />
      </Suspense>
    </main>
  );
}

async function HomeCta() {
  const user = await getCurrentUser();
  if (!user) return <SignInButton />;
  return (
    <Link
      href="/dashboard"
      className="w-fit rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
    >
      대시보드로 이동
    </Link>
  );
}
