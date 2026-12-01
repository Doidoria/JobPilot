import { describe, expect, it } from "vitest";
import { buildCompareRows, parseCompareIds } from "./compare";

const s = (id: number, kind: "REQUIRED" | "PREFERRED") => ({ id, name: `S${id}`, kind });

describe("buildCompareRows", () => {
  it("공통 기술이 위, 셀은 공고 순서대로", () => {
    const rows = buildCompareRows([[s(1, "REQUIRED"), s(2, "PREFERRED")], [s(1, "PREFERRED"), s(3, "REQUIRED")]]);
    expect(rows[0]).toMatchObject({ skillId: 1, cells: ["REQUIRED", "PREFERRED"], count: 2 });
    expect(rows.map((r) => r.skillId)).toEqual([1, 3, 2]); // 단독 기술은 필수가 많은 것 먼저
    expect(rows[2].cells).toEqual(["PREFERRED", null]);
  });
  it("공고가 비어 있으면 빈 배열", () => {
    expect(buildCompareRows([[], []])).toEqual([]);
  });
});

describe("parseCompareIds", () => {
  it("쉼표·반복 파라미터·중복 제거, 최대 3개", () => {
    expect(parseCompareIds("a,b,a")).toEqual(["a", "b"]);
    expect(parseCompareIds(["a", "b,c", "d"])).toEqual(["a", "b", "c"]);
    expect(parseCompareIds(undefined)).toEqual([]);
  });
});
