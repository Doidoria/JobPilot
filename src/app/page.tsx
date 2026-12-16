import { Suspense } from "react";
import Link from "next/link";
import { SignInButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/session";

const FEATURES = [
  {
    title: "공고를 붙여넣으면 AI가 정리",
    body: "텍스트나 캡처 이미지를 올리면 회사·경력·마감일·필수/우대 기술을 뽑아 저장해요. 결과는 저장 전에 직접 고칠 수 있어요.",
  },
  {
    title: "공고마다 내 매칭률",
    body: "내 기술과 숙련도를 기준으로 공고별 매칭률과 부족한 기술을 계산해요.",
  },
  {
    title: "무엇을 먼저 공부할지 숫자로",
    body: "자주 요구되는 기술과, 배우면 평균 매칭률이 가장 많이 오르는 기술을 순서대로 보여줘요.",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-10 px-4 py-16 sm:px-6 sm:py-24">
      <section className="flex flex-col gap-5">
        <p className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          개인용 취업 트래커
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Job<span className="text-indigo-600 dark:text-indigo-400">Pilot</span>
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
          채용공고를 붙여넣으면 AI가 구조화해 저장하고, 공고가 쌓일수록 무엇을 공부해야 하는지 숫자로 보여주는 개인용 취업 트래커.
        </p>
        {/* 세션(쿠키) 읽기는 Suspense 안에서만 — 나머지는 정적 셸로 프리렌더 */}
        <Suspense fallback={<div className="h-11" />}>
          <HomeCta />
        </Suspense>
      </section>

      <ul className="grid gap-3 sm:grid-cols-3">
        {FEATURES.map((f, i) => (
          <li
            key={f.title}
            className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
              {i + 1}
            </span>
            <h2 className="font-semibold">{f.title}</h2>
            <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{f.body}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function HomeCta() {
  const user = await getCurrentUser();
  if (!user) return <SignInButton />;
  return (
    <Link
      href="/dashboard"
      className="inline-flex min-h-11 w-fit items-center rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
    >
      대시보드로 이동
    </Link>
  );
}
