// 공고 비교 — 선택한 공고들의 기술을 한 표로 합친다 (순수 함수, 테스트 가능).
import type { PostingSkillInput } from "./matching";

export const COMPARE_MIN = 2;
export const COMPARE_MAX = 3;

export type CompareCell = "REQUIRED" | "PREFERRED" | null;
export type CompareRow = {
  skillId: number;
  name: string;
  /** 공고 순서와 같은 셀 배열 */
  cells: CompareCell[];
  /** 셀이 "이 중 N개" 묶음 멤버면 N, 아니면 null (cells와 같은 순서) */
  groupMins: (number | null)[];
  /** 이 기술을 요구하는 공고 수 */
  count: number;
};

/**
 * 행 정렬: 요구하는 공고 수 많은 순(모든 공고 공통 기술이 위) → 필수가 많은 순 → 이름순.
 */
export function buildCompareRows(postings: readonly (readonly PostingSkillInput[])[]): CompareRow[] {
  const rows = new Map<number, CompareRow>();
  postings.forEach((skills, idx) => {
    for (const s of skills) {
      const row = rows.get(s.id) ?? {
        skillId: s.id,
        name: s.name,
        cells: postings.map(() => null as CompareCell),
        groupMins: postings.map(() => null as number | null),
        count: 0,
      };
      row.cells[idx] = s.kind;
      row.groupMins[idx] = s.groupNo === null ? null : s.groupMin;
      rows.set(s.id, row);
    }
  });
  const list = [...rows.values()].map((r) => ({ ...r, count: r.cells.filter((c) => c !== null).length }));
  const required = (r: CompareRow) => r.cells.filter((c) => c === "REQUIRED").length;
  return list.sort((a, b) => b.count - a.count || required(b) - required(a) || a.name.localeCompare(b.name));
}

/** 쿼리스트링 ids → 중복 제거한 id 목록 (최대 COMPARE_MAX). 형식 검증은 조회 단계(UUID_RE)에서 한다. */
export function parseCompareIds(raw: string | string[] | undefined): string[] {
  const parts = (Array.isArray(raw) ? raw : raw ? [raw] : []).flatMap((v) => v.split(","));
  return [...new Set(parts.map((p) => p.trim()).filter(Boolean))].slice(0, COMPARE_MAX);
}
