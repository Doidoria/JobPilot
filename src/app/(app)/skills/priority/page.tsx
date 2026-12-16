import { Suspense } from "react";
import Link from "next/link";
import { BackLink, PageHeader } from "@/components/shell/page-header";
import { ASSUMED_LEVEL } from "@/lib/learning";
import { LEVEL_LABELS } from "@/lib/matching";
import { requireUser } from "@/lib/session";
import { getLearningPriority } from "@/server/learning/queries";
import { EmptyState } from "@/components/empty-state";
import { buttonClass } from "@/components/postings/styles";

export default function LearningPriorityPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <BackLink href="/skills">내 기술</BackLink>
      <PageHeader
        title="학습 우선순위"
        description={`아직 없는 기술을 ${LEVEL_LABELS[ASSUMED_LEVEL]}으로 익히면 평균 매칭률이 몇 %p 오르는지 계산해요. (불합격 공고 제외)`}
      />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <PriorityList />
      </Suspense>
    </main>
  );
}

async function PriorityList() {
  const user = await requireUser();
  const data = await getLearningPriority(user.id);

  if (data.baseAvg === null) {
    return (
      <EmptyState title="기술 정보가 있는 공고가 아직 없어요." description="공고가 쌓일수록 어떤 기술을 먼저 배우면 좋을지 더 정확해져요.">
        <Link href="/postings/new" className={buttonClass}>
          공고를 등록해 보세요.
        </Link>
      </EmptyState>
    );
  }
  if (data.items.length === 0) {
    return <p className="text-sm text-neutral-500">더 올릴 수 있는 기술이 없어요. 현재 평균 매칭률 {data.baseAvg}%</p>;
  }

  const max = Math.max(...data.items.map((i) => i.gain));
  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-neutral-600 dark:text-neutral-400" data-testid="learning-base">
        현재 평균 매칭률 <strong>{data.baseAvg}%</strong> · 공고 {data.postingCount}개 기준
      </p>
      <ol className="flex flex-col gap-3" data-testid="learning-list">
        {data.items.map((i, idx) => (
          <li key={i.skillId} className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2.5 font-medium">
                <span
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    idx < 3 ? "bg-indigo-600 text-white" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                  }`}
                >
                  {idx + 1}
                </span>
                {i.name}
              </span>
              <span className="text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">+{i.gain}%p</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(i.gain / max) * 100}%` }} />
            </div>
            <p className="text-xs text-neutral-500">
              공고 {i.postings}개 요구 · 필수 {i.required}개
            </p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-neutral-500">각 기술을 따로 배웠을 때의 상승폭이에요. 여러 개를 합치면 값이 정확히 더해지지는 않아요.</p>
    </section>
  );
}
