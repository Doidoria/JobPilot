import { describe, expect, it } from "vitest";
import { calcMatch, rankMissing, type PostingSkillInput } from "./matching";

const req = (id: number, name = `s${id}`): PostingSkillInput => ({ id, name, kind: "REQUIRED", groupNo: null, groupMin: null });
const pref = (id: number, name = `s${id}`): PostingSkillInput => ({ id, name, kind: "PREFERRED", groupNo: null, groupMin: null });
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
    expect(r.matched).toMatchObject([{ id: 1, name: "React", kind: "REQUIRED", level: 2 }]);
    expect(r.missing).toMatchObject([{ id: 2, name: "Docker", kind: "PREFERRED" }]);
    expect(r.matched).toHaveLength(1);
    expect(r.missing).toHaveLength(1);
  });
});

// 묶음("이 중 min개") — 단독 기술은 크기 1·min 1인 묶음과 같다
const g = (id: number, groupNo: number, groupMin: number, kind: "REQUIRED" | "PREFERRED" = "REQUIRED"): PostingSkillInput => ({
  id,
  name: `s${id}`,
  kind,
  groupNo,
  groupMin,
});

describe("calcMatch — 기술 묶음", () => {
  it("택1 묶음: 멤버 하나만 고급이어도 그 묶음은 만점", () => {
    // PHP(1) 또는 Node.js(2) 중 1개 필수 → Node.js 고급 보유 → 100%
    expect(calcMatch([g(1, 1, 1), g(2, 1, 1)], owned([2, 3])).percent).toBe(100);
  });

  it("택1 묶음을 단독 필수 둘로 잡던 예전 방식보다 높게 나온다", () => {
    const asSingles = calcMatch([req(1), req(2)], owned([2, 3])).percent; // 3 / 6
    const asGroup = calcMatch([g(1, 1, 1), g(2, 1, 1)], owned([2, 3])).percent;
    expect(asSingles).toBe(50);
    expect(asGroup).toBe(100);
  });

  it("택2 묶음: 보유 멤버 인정 비율 중 큰 것부터 min개를 더한다", () => {
    // 5개 중 2개 필요, 고급(1) + 초급(0.5) + 중급(0.75) 보유 → 상위 2개 = 1 + 0.75 → 1.75 / 2
    const skills = [g(1, 1, 2), g(2, 1, 2), g(3, 1, 2), g(4, 1, 2), g(5, 1, 2)];
    expect(calcMatch(skills, owned([1, 3], [2, 1], [3, 2])).percent).toBe(88);
  });

  it("묶음 가중치는 W × min — 단독 기술과 섞여도 비율이 맞다", () => {
    // 단독 필수 A(10) 미보유 (3점), 택2 필수 묶음 (6점) 중 1개 고급 보유 → 3 / 9
    const skills = [req(10), g(1, 1, 2), g(2, 1, 2), g(3, 1, 2)];
    expect(calcMatch(skills, owned([1, 3])).percent).toBe(33);
  });

  it("묶음 상태: 보유 수·충족 여부, 미보유 멤버는 missing(단독 전용)에 넣지 않는다", () => {
    const r = calcMatch([req(10), g(1, 1, 1), g(2, 1, 1), g(3, 2, 2, "PREFERRED"), g(4, 2, 2, "PREFERRED"), g(5, 2, 2, "PREFERRED")], owned([2, 2], [3, 3]));
    expect(r.missing.map((s) => s.id)).toEqual([10]);
    expect(r.groups).toMatchObject([
      { groupNo: 1, kind: "REQUIRED", min: 1, owned: 1, satisfied: true },
      { groupNo: 2, kind: "PREFERRED", min: 2, owned: 1, satisfied: false },
    ]);
    expect(r.matched.map((s) => s.id).sort()).toEqual([2, 3]);
  });
});

describe("rankMissing — 부족 기술 가중 빈도", () => {
  it("단독 기술은 W, 필수면 required로 센다", () => {
    const r = rankMissing([[req(1), pref(2)], [req(1)]], owned(), 5);
    expect(r).toMatchObject([
      { skillId: 1, postings: 2, required: 2, score: 6 },
      { skillId: 2, postings: 1, required: 0, score: 1 },
    ]);
  });

  it("충족된 묶음의 멤버는 부족 기술이 아니다", () => {
    expect(rankMissing([[g(1, 1, 1), g(2, 1, 1), g(3, 1, 1)]], owned([2, 1]), 5)).toEqual([]);
  });

  it("미충족 묶음은 남은 개수 × W를 미보유 멤버에게 나눈다 (required로는 안 센다)", () => {
    // 4개 중 2개 필수, 1개 보유 → 남은 1개 × 3점을 미보유 3개가 1점씩
    const r = rankMissing([[g(1, 1, 2), g(2, 1, 2), g(3, 1, 2), g(4, 1, 2)]], owned([1, 2]), 5);
    expect(r.map((m) => [m.skillId, m.score, m.required])).toEqual([
      [2, 1, 0],
      [3, 1, 0],
      [4, 1, 0],
    ]);
  });

  it("엘핀처럼 큰 묶음의 멤버가 단독 필수보다 위로 올라가지 않는다", () => {
    const pool = Array.from({ length: 12 }, (_, i) => g(100 + i, 1, 2));
    const r = rankMissing([[req(1), ...pool]], owned(), 3);
    expect(r[0].skillId).toBe(1);
    expect(r[0].score).toBe(3);
    expect(r[1].score).toBe(0.5);
  });
});
