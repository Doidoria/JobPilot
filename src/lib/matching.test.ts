import { describe, expect, it } from "vitest";
import { calcMatch, type PostingSkillInput } from "./matching";

const req = (id: number, name = `s${id}`): PostingSkillInput => ({ id, name, kind: "REQUIRED" });
const pref = (id: number, name = `s${id}`): PostingSkillInput => ({ id, name, kind: "PREFERRED" });
const owned = (...pairs: [number, number][]) => new Map(pairs);

describe("calcMatch", () => {
  it("공고에 기술이 없으면 null", () => {
    expect(calcMatch([], owned()).percent).toBeNull();
  });

  it("보유 기술이 없으면 0%", () => {
    const r = calcMatch([req(1), pref(2)], owned());
    expect(r.percent).toBe(0);
    expect(r.matched).toHaveLength(0);
    expect(r.missing).toHaveLength(2);
  });

  it("모두 고급으로 보유하면 100%", () => {
    expect(calcMatch([req(1), req(2), pref(3)], owned([1, 3], [2, 3], [3, 3])).percent).toBe(100);
  });

  it("필수 3점·우대 1점 가중치", () => {
    // 필수 1개 보유, 우대 1개 미보유 → 3 / 4
    expect(calcMatch([req(1), pref(2)], owned([1, 3])).percent).toBe(75);
    // 필수 미보유, 우대 보유 → 1 / 4
    expect(calcMatch([req(1), pref(2)], owned([2, 3])).percent).toBe(25);
  });

  it("레벨별 인정 비율 50/75/100%", () => {
    expect(calcMatch([req(1)], owned([1, 1])).percent).toBe(50);
    expect(calcMatch([req(1)], owned([1, 2])).percent).toBe(75);
    expect(calcMatch([req(1)], owned([1, 3])).percent).toBe(100);
  });

  it("반올림: 52.5 → 53", () => {
    // 필수 3개 중 고급 1개·중급 1개, 우대 1개 미보유: (3 + 2.25) / 10 = 52.5%
    const skills = [req(1), req(2), req(3), pref(4)];
    expect(calcMatch(skills, owned([1, 3], [2, 2])).percent).toBe(53);
  });

  it("범위를 벗어난 레벨은 보유로 치지 않는다", () => {
    const r = calcMatch([req(1)], owned([1, 0]));
    expect(r.percent).toBe(0);
    expect(r.missing.map((s) => s.id)).toEqual([1]);
  });

  it("공고에 없는 보유 기술은 영향이 없다", () => {
    expect(calcMatch([req(1)], owned([1, 3], [99, 3])).percent).toBe(100);
  });

  it("맞는 기술에는 레벨이, 부족한 기술에는 필수/우대가 남는다", () => {
    const r = calcMatch([req(1, "React"), pref(2, "Docker")], owned([1, 2]));
    expect(r.matched).toEqual([{ id: 1, name: "React", kind: "REQUIRED", level: 2 }]);
    expect(r.missing).toEqual([{ id: 2, name: "Docker", kind: "PREFERRED" }]);
  });
});
