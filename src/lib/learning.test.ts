import { describe, expect, it } from "vitest";
import { avgMatchPercent, rankLearning } from "./learning";
import type { PostingSkillInput } from "./matching";

const s = (id: number, kind: "REQUIRED" | "PREFERRED" = "REQUIRED"): PostingSkillInput => ({ id, name: `S${id}`, kind });

describe("rankLearning", () => {
  it("공고 없음/기술 없음 → baseAvg null, 항목 없음", () => {
    expect(rankLearning([], new Map())).toEqual({ baseAvg: null, items: [] });
    expect(rankLearning([[]], new Map())).toEqual({ baseAvg: null, items: [] });
  });

  it("중급(75%) 가정: 필수 1개짜리 공고 1개에서 기술을 배우면 +75%p", () => {
    const r = rankLearning([[s(1)]], new Map());
    expect(r.baseAvg).toBe(0);
    expect(r.items).toEqual([{ skillId: 1, name: "S1", postings: 1, required: 1, gain: 75 }]);
  });

  it("여러 공고에 걸친 기술이 더 큰 상승폭, 평균 기준", () => {
    // 기술1: 공고 2개 → (75+38)/3 = +37.7 / 기술2: 공고 1개(필수 2개 중) → 38/3 = +12.7
    const r = rankLearning([[s(1)], [s(1), s(2)], [s(3, "PREFERRED")]], new Map());
    expect(r.items[0]).toMatchObject({ skillId: 1, gain: 37.7 });
    expect(r.items.find((i) => i.skillId === 2)?.gain).toBe(12.7);
  });

  it("이미 가진 기술은 후보에서 제외, 상승 없는 기술(이미 초급 이상 등)은 제외", () => {
    const owned = new Map([[1, 3]]);
    const r = rankLearning([[s(1), s(2)]], owned);
    expect(r.items.map((i) => i.skillId)).toEqual([2]);
  });

  it("동점이면 공고 수 많은 순, 그다음 이름순", () => {
    const r = rankLearning([[s(1), s(2)], [s(1)]], new Map());
    expect(r.items.map((i) => i.skillId)[0]).toBe(1);
  });

  it("avgMatchPercent는 calcMatch 평균 (기술 없는 공고 제외)", () => {
    expect(avgMatchPercent([[s(1)], []], new Map([[1, 3]]))).toBe(100);
  });
});
