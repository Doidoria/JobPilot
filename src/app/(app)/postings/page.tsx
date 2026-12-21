import { Suspense } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonClass, compactSelectClass, inputClass, subButtonClass } from "@/components/postings/styles";
import { PageHeader } from "@/components/shell/page-header";
import { DeadlineBadge, SkillChip, StatusBadge } from "@/components/postings/badges";
import { todayKst } from "@/lib/date";
import { deadlineInfo, POSTING_STATUSES, POSTING_STATUS_LABELS } from "@/lib/postings/format";
import {
  DEADLINE_FILTER_LABELS,
  CAREER_FILTER_LABELS,
  CAREER_FILTERS,
  DEADLINE_FILTERS,
  hasActiveFilter,
  LIST_SORT_LABELS,
  LIST_SORTS,
  parseListFilter,
  SEARCH_MAX,
  type ListFilter,
} from "@/lib/postings/list-filter";
import { WORK_STYLE_LABELS, WORK_STYLES } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { listPostings, POSTING_LIST_LIMIT } from "@/server/postings/queries";

const SKILLS_PREVIEW = 6;

export default function PostingsPage({ searchParams }: PageProps<"/postings">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <PageHeader
        title="내 공고"
        actions={
          <Link href="/postings/compare" className={subButtonClass}>
            공고 비교
          </Link>
        }
      />
      {/* 쿼리스트링(요청 시점 값)은 Suspense 안에서만 읽는다 */}
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        {searchParams.then((params) => (
          <PostingList filter={parseListFilter(params)} />
        ))}
      </Suspense>
    </main>
  );
}

async function PostingList({ filter }: { filter: ListFilter }) {
  const user = await requireUser();
  const today = todayKst();
  const { items, total, regions } = await listPostings(user.id, filter, today);

  if (total === 0) {
    return (
      <EmptyState title="아직 등록한 공고가 없어요." description="채용 사이트의 공고 내용을 붙여넣거나 캡처 이미지를 올리면 AI가 정리해 줘요.">
        <Link href="/postings/new" className={buttonClass}>
          첫 공고 등록하기
        </Link>
      </EmptyState>
    );
  }

  const filtered = hasActiveFilter(filter);

  return (
    <section className="flex flex-col gap-3">
      <FilterBar filter={filter} regions={regions} />
      <p className="text-xs text-neutral-500" data-testid="list-count">
        {filtered ? `${total}개 중 ${items.length}개` : `${items.length}개`}
        {items.length === POSTING_LIST_LIMIT ? ` (최근 ${POSTING_LIST_LIMIT}개까지 표시)` : ""}
      </p>
      {items.length === 0 ? (
        <EmptyState title="조건에 맞는 공고가 없어요." description="검색어나 필터를 바꿔 보세요.">
          <Link href="/postings" className={subButtonClass}>
            필터 초기화
          </Link>
        </EmptyState>
      ) : (
        <ul
          className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900"
          data-testid="posting-list"
        >
          {items.map((p) => {
            const extra = p.requiredSkills.length - SKILLS_PREVIEW;
            const meta = [p.location, p.workStyle ? WORK_STYLE_LABELS[p.workStyle] : null].filter(Boolean).join(" · ");
            return (
              <li key={p.id}>
                <Link
                  href={`/postings/${p.id}`}
                  className="flex flex-col gap-2 p-4 transition-colors hover:bg-neutral-50 active:bg-neutral-100 dark:hover:bg-neutral-800/60"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-neutral-500">
                        {p.company}
                        {meta && <span className="ml-1.5 text-neutral-400">· {meta}</span>}
                      </p>
                      <p className="truncate font-medium">{p.title}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <MatchBadge percent={p.matchPercent} />
                      <DeadlineBadge info={deadlineInfo(p.deadline, today)} />
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                  {(p.requiredSkills.length > 0 || p.preferredCount > 0 || p.groupCount > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {p.requiredSkills.slice(0, SKILLS_PREVIEW).map((s) => (
                        <SkillChip key={s} name={s} kind="REQUIRED" />
                      ))}
                      {extra > 0 && <span className="text-xs text-neutral-500">+{extra}</span>}
                      {p.preferredCount > 0 && <span className="text-xs text-neutral-500">우대 {p.preferredCount}개</span>}
                      {p.groupCount > 0 && <span className="text-xs text-neutral-500">선택 묶음 {p.groupCount}개</span>}
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** 매칭률 배지: 70% 이상 초록, 40% 이상 노랑, 그 아래 회색 (기술 정보 없으면 표시 안 함) */
function MatchBadge({ percent }: { percent: number | null }) {
  if (percent === null) return null;
  const tone =
    percent >= 70
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
      : percent >= 40
        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
        : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400";
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`} data-testid="list-match">
      매칭 {percent}%
    </span>
  );
}

/** 검색·필터·정렬 — GET 폼이라 JS 없이도 동작하고, 결과 URL을 공유·새로고침할 수 있다 */
function FilterBar({ filter, regions }: { filter: ListFilter; regions: string[] }) {
  // 저장된 공고에 없는 지역이 URL에 있어도 선택 상태가 보이게 목록에 포함
  const regionOptions = filter.region && !regions.includes(filter.region) ? [...regions, filter.region] : regions;
  const select = `${compactSelectClass} sm:min-h-9 sm:text-sm`;
  return (
    <form method="get" action="/postings" className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900" data-testid="filter-bar">
      <div className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={filter.q}
          maxLength={SEARCH_MAX}
          placeholder="회사명·포지션 검색"
          aria-label="회사명·포지션 검색"
          className={`${inputClass} sm:min-h-9`}
        />
        <button type="submit" className={`${buttonClass} shrink-0 whitespace-nowrap sm:min-h-9`}>
          적용
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <select name="status" defaultValue={filter.status ?? ""} aria-label="지원 상태" className={select}>
          <option value="">상태 전체</option>
          {POSTING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {POSTING_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select name="region" defaultValue={filter.region ?? ""} aria-label="지역" className={select}>
          <option value="">지역 전체</option>
          {regionOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select name="work" defaultValue={filter.work ?? ""} aria-label="근무 형태" className={select}>
          <option value="">근무 형태 전체</option>
          {WORK_STYLES.map((w) => (
            <option key={w} value={w}>
              {WORK_STYLE_LABELS[w]}
            </option>
          ))}
        </select>
        <select name="deadline" defaultValue={filter.deadline} aria-label="마감" className={select}>
          {DEADLINE_FILTERS.map((d) => (
            <option key={d} value={d}>
              {d === "all" ? "마감 전체" : DEADLINE_FILTER_LABELS[d]}
            </option>
          ))}
        </select>
        <select name="career" defaultValue={filter.career} aria-label="경력" className={select}>
          {CAREER_FILTERS.map((c) => (
            <option key={c} value={c}>
              {CAREER_FILTER_LABELS[c]}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={filter.sort} aria-label="정렬" className={select}>
          {LIST_SORTS.map((s) => (
            <option key={s} value={s}>
              {LIST_SORT_LABELS[s]}
            </option>
          ))}
        </select>
        {(hasActiveFilter(filter) || filter.sort !== "latest") && (
          <Link href="/postings" className="col-span-2 text-center text-xs text-neutral-500 underline sm:col-span-1">
            초기화
          </Link>
        )}
      </div>
    </form>
  );
}
