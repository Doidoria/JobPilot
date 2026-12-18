// 공고 목록 필터·정렬 — 쿼리스트링 ↔ 조건 (순수 함수, 테스트 대상). 잘못된 값은 오류 대신 기본값으로 바꾼다.
import type { PostingStatus } from "@/db/schema";
import { isPostingStatus } from "./format";
import { WORK_STYLES, type WorkStyle } from "./schema";

export const LIST_SORTS = ["latest", "deadline", "match", "company"] as const;
export type ListSort = (typeof LIST_SORTS)[number];
export const LIST_SORT_LABELS: Record<ListSort, string> = {
  latest: "최신 등록순",
  deadline: "마감 임박순",
  match: "매칭률 높은순",
  company: "회사명순",
};

/** open: 마감 안 됨(상시 포함) / closed: 마감 지남 / all */
export const DEADLINE_FILTERS = ["all", "open", "closed"] as const;
export type DeadlineFilter = (typeof DEADLINE_FILTERS)[number];
export const DEADLINE_FILTER_LABELS: Record<DeadlineFilter, string> = { all: "전체", open: "마감 전(상시 포함)", closed: "마감 지남" };

export const SEARCH_MAX = 50;

export type ListFilter = {
  /** 회사명·포지션 검색어 (빈 문자열 = 없음) */
  q: string;
  status: PostingStatus | null;
  /** 근무지 시·도 (예: 서울) */
  region: string | null;
  work: WorkStyle | null;
  deadline: DeadlineFilter;
  sort: ListSort;
};

export const DEFAULT_FILTER: ListFilter = { q: "", status: null, region: null, work: null, deadline: "all", sort: "latest" };

type Params = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function oneOf<T extends string>(list: readonly T[], value: string, fallback: T): T {
  return (list as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function parseListFilter(params: Params): ListFilter {
  const status = first(params.status);
  const work = first(params.work);
  const region = first(params.region);
  return {
    q: first(params.q).slice(0, SEARCH_MAX),
    status: isPostingStatus(status) ? status : null,
    region: region && region.length <= 20 ? region : null,
    work: (WORK_STYLES as readonly string[]).includes(work) ? (work as WorkStyle) : null,
    deadline: oneOf(DEADLINE_FILTERS, first(params.deadline), "all"),
    sort: oneOf(LIST_SORTS, first(params.sort), "latest"),
  };
}

/** 기본값이 아닌 조건만 쿼리스트링으로 (링크·초기화용) */
export function filterToQuery(f: ListFilter): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status) p.set("status", f.status);
  if (f.region) p.set("region", f.region);
  if (f.work) p.set("work", f.work);
  if (f.deadline !== "all") p.set("deadline", f.deadline);
  if (f.sort !== "latest") p.set("sort", f.sort);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** 정렬을 뺀 거르는 조건이 하나라도 있는지 */
export function hasActiveFilter(f: ListFilter): boolean {
  return Boolean(f.q || f.status || f.region || f.work || f.deadline !== "all");
}

/** 근무지 "서울 강서구" → "서울" (지역 필터 단위) */
export function regionOf(location: string | null): string | null {
  const head = location?.trim().split(/\s+/)[0];
  return head ? head : null;
}

/** LIKE 패턴용 이스케이프 (사용자 검색어의 %·_가 와일드카드로 동작하지 않게) */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export type SortableItem = { company: string; deadline: string | null; createdAt: Date; matchPercent: number | null };

/**
 * 정렬 (DB 필터 후 메모리에서 — 매칭률은 calcMatch로 계산한 값이라 SQL로 정렬할 수 없다).
 * 없는 값(마감 상시, 매칭률 없음)은 항상 뒤로. 같으면 최신 등록순.
 */
export function sortPostings<T extends SortableItem>(items: readonly T[], sort: ListSort): T[] {
  const latest = (a: T, b: T) => b.createdAt.getTime() - a.createdAt.getTime();
  const nullsLast = <V>(a: V | null, b: V | null, cmp: (x: V, y: V) => number) =>
    a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : cmp(a, b);
  const by: Record<ListSort, (a: T, b: T) => number> = {
    latest,
    deadline: (a, b) => nullsLast(a.deadline, b.deadline, (x, y) => x.localeCompare(y)) || latest(a, b),
    match: (a, b) => nullsLast(a.matchPercent, b.matchPercent, (x, y) => y - x) || latest(a, b),
    company: (a, b) => a.company.localeCompare(b.company, "ko") || latest(a, b),
  };
  return [...items].sort(by[sort]);
}
