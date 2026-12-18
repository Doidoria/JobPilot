import { describe, expect, it } from "vitest";
import { DEFAULT_FILTER, escapeLike, filterToQuery, hasActiveFilter, parseListFilter, regionOf, sortPostings } from "./list-filter";

describe("parseListFilter / filterToQuery", () => {
  it("빈 쿼리는 기본값", () => {
    expect(parseListFilter({})).toEqual(DEFAULT_FILTER);
    expect(filterToQuery(DEFAULT_FILTER)).toBe("");
  });

  it("올바른 값은 그대로, 잘못된 값은 기본값으로", () => {
    const f = parseListFilter({ q: "  토스 ", status: "APPLIED", region: "서울", work: "HYBRID", deadline: "open", sort: "match" });
    expect(f).toEqual({ q: "토스", status: "APPLIED", region: "서울", work: "HYBRID", deadline: "open", sort: "match" });
    expect(parseListFilter({ status: "HACK", work: "OFFICE", deadline: "x", sort: "drop table" })).toEqual(DEFAULT_FILTER);
  });

  it("배열 값은 첫 번째만, 검색어는 50자까지", () => {
    expect(parseListFilter({ status: ["INTERVIEW", "APPLIED"], q: "가".repeat(80) })).toMatchObject({ status: "INTERVIEW", q: "가".repeat(50) });
  });

  it("왕복: 조건 → 쿼리 → 조건", () => {
    const f = parseListFilter({ q: "a&b", region: "경기", sort: "deadline" });
    const back = parseListFilter(Object.fromEntries(new URLSearchParams(filterToQuery(f).slice(1))));
    expect(back).toEqual(f);
  });

  it("정렬만 바꾼 건 필터가 아니다", () => {
    expect(hasActiveFilter({ ...DEFAULT_FILTER, sort: "match" })).toBe(false);
    expect(hasActiveFilter({ ...DEFAULT_FILTER, deadline: "open" })).toBe(true);
  });
});

describe("regionOf / escapeLike", () => {
  it("근무지 첫 단어가 지역", () => {
    expect(regionOf("서울 강서구")).toBe("서울");
    expect(regionOf("  경기 성남시 분당구")).toBe("경기");
    expect(regionOf(null)).toBeNull();
    expect(regionOf("  ")).toBeNull();
  });

  it("LIKE 와일드카드 이스케이프", () => {
    expect(escapeLike("50%_할인\\")).toBe("50\\%\\_할인\\\\");
  });
});

describe("sortPostings", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  const items = [
    { id: "a", company: "카카오", deadline: null, createdAt: d("2026-12-03"), matchPercent: 40 },
    { id: "b", company: "토스", deadline: "2026-12-20", createdAt: d("2026-12-01"), matchPercent: null },
    { id: "c", company: "네이버", deadline: "2026-12-19", createdAt: d("2026-12-02"), matchPercent: 80 },
    { id: "d", company: "당근", deadline: "2026-12-19", createdAt: d("2026-12-04"), matchPercent: 40 },
  ];
  const ids = (sort: Parameters<typeof sortPostings>[1]) => sortPostings(items, sort).map((i) => i.id).join("");

  it("최신 등록순", () => expect(ids("latest")).toBe("dacb"));
  it("마감 임박순: 같은 날은 최신순, 상시는 맨 뒤", () => expect(ids("deadline")).toBe("dcba"));
  it("매칭률 높은순: 같으면 최신순, 매칭률 없음은 맨 뒤", () => expect(ids("match")).toBe("cdab"));
  it("회사명순(가나다)", () => expect(ids("company")).toBe("cdab"));
  it("원본 배열은 그대로", () => {
    sortPostings(items, "match");
    expect(items.map((i) => i.id).join("")).toBe("abcd");
  });
});
