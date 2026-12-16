import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/postings/badges";
import { barTrackClass, buttonClass, cardClass, cardTitleClass, subButtonClass } from "@/components/postings/styles";
import { todayKst } from "@/lib/date";
import { deadlineInfo, interviewLabel, POSTING_STATUSES } from "@/lib/postings/format";
import { getDashboardData, INTERVIEW_DAYS, URGENT_DAYS, type DemandItem } from "@/server/dashboard/queries";

export async function DashboardStats({ userId }: { userId: string }) {
  const today = todayKst();
  const data = await getDashboardData(userId, today);

  if (data.totalPostings === 0) {
    return (
      <EmptyState
        title="아직 집계할 공고가 없어요."
        description="① 내 기술을 등록하고 ② 관심 있는 공고를 붙여넣으면, 공고별 매칭률과 부족한 기술을 여기서 모아 보여줘요."
      >
        <Link href="/skills" className={subButtonClass}>
          내 기술 등록
        </Link>
        <Link href="/postings/new" className={buttonClass}>
          첫 공고 등록하기
        </Link>
      </EmptyState>
    );
  }

  const maxDemand = Math.max(1, ...data.demandTop.map((d) => d.postings));

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="상태별 개수" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {POSTING_STATUSES.map((s) => (
          <Link
            key={s}
            href="/board"
            data-testid={`count-${s}`}
            className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-3 shadow-sm transition-colors hover:border-indigo-300 sm:p-4 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-indigo-800"
          >
            <StatusBadge status={s} />
            <span className="text-2xl font-bold tabular-nums">{data.statusCounts[s]}</span>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`flex flex-col gap-2 ${cardClass}`}>
          <h2 className={cardTitleClass}>평균 매칭률</h2>
          <p className="text-4xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300" data-testid="avg-match">
            {data.avgMatchPercent === null ? "—" : `${data.avgMatchPercent}%`}
          </p>
          {data.avgMatchPercent !== null && (
            <div className={`h-2 ${barTrackClass}`} role="presentation">
              <div className="h-full rounded-full bg-indigo-500" style={{ width: `${data.avgMatchPercent}%` }} />
            </div>
          )}
          <p className="text-xs text-neutral-500">
            불합격을 뺀 공고 기준이에요. 기술 정보가 없는 공고는 제외해요.{" "}
            <Link href="/skills" className="underline">
              내 기술 관리
            </Link>
          </p>
        </section>

        <section className={`flex flex-col gap-2 ${cardClass}`}>
          <h2 className={cardTitleClass}>
            마감 임박 <span className="font-normal text-neutral-500">D-{URGENT_DAYS} 이내 · 아직 지원 안 한 공고</span>
          </h2>
          {data.urgent.length === 0 ? (
            <p className="text-sm text-neutral-500">임박한 공고가 없어요.</p>
          ) : (
            <ul className="flex flex-col gap-1.5" data-testid="urgent-list">
              {data.urgent.map((u) => {
                const info = deadlineInfo(u.deadline, today);
                return (
                  <li key={u.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/postings/${u.id}`} className="truncate hover:underline">
                      {u.company} · {u.title}
                    </Link>
                    <span className="shrink-0 text-xs font-semibold text-red-600">{info.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {data.interviews.length > 0 && (
        <section className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm sm:p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <h2 className={cardTitleClass}>
            다가오는 면접 <span className="font-normal text-neutral-500">{INTERVIEW_DAYS}일 이내</span>
          </h2>
          <ul className="flex flex-col gap-1.5" data-testid="interview-list">
            {data.interviews.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
                <Link href={`/postings/${i.id}`} className="truncate hover:underline">
                  {i.company} · {i.title}
                </Link>
                <span className="shrink-0 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {i.interviewOn} · {interviewLabel(i.interviewOn, today)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`flex flex-col gap-3 ${cardClass}`}>
          <h2 className={cardTitleClass}>
            기술 요구 빈도 Top {data.demandTop.length} <span className="font-normal text-neutral-500">전체 공고 {data.totalPostings}개 중</span>
          </h2>
          {data.demandTop.length === 0 ? (
            <p className="text-sm text-neutral-500">공고에 기술 정보가 없어요.</p>
          ) : (
            <ol className="flex flex-col gap-2" data-testid="demand-list">
              {data.demandTop.map((d) => (
                <DemandRow key={d.skillId} item={d} max={maxDemand} />
              ))}
            </ol>
          )}
        </section>

        <section className={`flex flex-col gap-3 ${cardClass}`}>
          <h2 className={cardTitleClass}>
            부족 기술 Top {data.missingTop.length} <span className="font-normal text-neutral-500">필수 3점·우대 1점으로 집계</span>
          </h2>
          <Link href="/skills/priority" className="w-fit text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            배우면 매칭률이 얼마나 오를까? →
          </Link>
          {data.missingTop.length === 0 ? (
            <p className="text-sm text-neutral-500">부족한 기술이 없어요. 🎉</p>
          ) : (
            <ol className="flex flex-col gap-2" data-testid="missing-list">
              {data.missingTop.map((m) => (
                <li key={m.skillId} className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2 text-sm last:border-0 last:pb-0 dark:border-neutral-800">
                  <span className="font-medium">{m.name}</span>
                  <span className="text-xs text-neutral-500">
                    공고 {m.postings}개 · 필수 {m.required}개
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function DemandRow({ item, max }: { item: DemandItem; max: number }) {
  return (
    <li className="flex flex-col gap-1 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-medium">
          {item.name}
          {item.owned && <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-normal text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">보유</span>}
        </span>
        <span className="text-xs tabular-nums text-neutral-500">
          {item.postings}개 · 필수 {item.required}
        </span>
      </div>
      <div className={`h-1.5 ${barTrackClass}`} role="presentation">
        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(item.postings / max) * 100}%` }} />
      </div>
    </li>
  );
}
