import { describe, expect, it } from "vitest";
import { buildSkillRows, draftSkillsFromRows, formatSkillGroups, parseSkillGroups } from "./groups";

describe("parseSkillGroups / formatSkillGroups", () => {
  it("한 줄에 묶음 하나, 숫자를 빼면 1개", () => {
    const r = parseSkillGroups("필수 1: PHP, Node.js\n\n우대 2: AWS, Docker, Kubernetes\n필수: MySQL, PostgreSQL");
    expect(r).toEqual({
      ok: true,
      groups: [
        { kind: "REQUIRED", min: 1, skills: ["PHP", "Node.js"] },
        { kind: "PREFERRED", min: 2, skills: ["AWS", "Docker", "Kubernetes"] },
        { kind: "REQUIRED", min: 1, skills: ["MySQL", "PostgreSQL"] },
      ],
    });
  });

  it("왕복: format → parse 결과가 같다", () => {
    const groups = [
      { kind: "REQUIRED" as const, min: 2, skills: ["React", "Go", "Spring Boot"] },
      { kind: "PREFERRED" as const, min: 1, skills: ["PHP", "Node.js"] },
    ];
    expect(parseSkillGroups(formatSkillGroups(groups))).toEqual({ ok: true, groups });
    expect(parseSkillGroups("")).toEqual({ ok: true, groups: [] });
  });

  it("형식·개수 오류", () => {
    expect(parseSkillGroups("PHP 또는 Node.js").ok).toBe(false);
    expect(parseSkillGroups("필수 1: PHP").ok).toBe(false); // 멤버 1개
    expect(parseSkillGroups("필수 2: PHP, Node.js").ok).toBe(false); // min = 크기 → 묶음이 아님
    expect(parseSkillGroups("필수 0: PHP, Node.js").ok).toBe(false);
    expect(parseSkillGroups("필수 1: PHP, php").ok).toBe(false); // 중복 제거 후 1개
  });
});

describe("buildSkillRows", () => {
  it("단독 필수 → 묶음 → 단독 우대, 묶음 번호는 1부터", () => {
    expect(
      buildSkillRows({
        required: [1],
        groups: [
          { kind: "REQUIRED", min: 1, ids: [2, 3] },
          { kind: "PREFERRED", min: 2, ids: [4, 5, 6] },
        ],
        preferred: [7],
      }),
    ).toEqual([
      { skillId: 1, kind: "REQUIRED", groupNo: null, groupMin: null },
      { skillId: 2, kind: "REQUIRED", groupNo: 1, groupMin: 1 },
      { skillId: 3, kind: "REQUIRED", groupNo: 1, groupMin: 1 },
      { skillId: 4, kind: "PREFERRED", groupNo: 2, groupMin: 2 },
      { skillId: 5, kind: "PREFERRED", groupNo: 2, groupMin: 2 },
      { skillId: 6, kind: "PREFERRED", groupNo: 2, groupMin: 2 },
      { skillId: 7, kind: "PREFERRED", groupNo: null, groupMin: null },
    ]);
  });

  it("별칭으로 같은 id가 된 멤버는 합쳐지고, 크기 1이 되면 단독 기술로", () => {
    // React.js와 리액트가 둘 다 id 2 → 묶음 [2] → 단독 필수
    expect(buildSkillRows({ required: [], groups: [{ kind: "REQUIRED", min: 1, ids: [2, 2] }], preferred: [] })).toEqual([
      { skillId: 2, kind: "REQUIRED", groupNo: null, groupMin: null },
    ]);
  });

  it("단독 필수에 이미 있는 멤버는 묶음에서 빠지고 min은 크기 이하로", () => {
    // 묶음 [1,2,3] min 2 인데 1이 단독 필수 → [2,3] min 2 = 크기 → 둘 다 단독 필수로 풀림
    expect(buildSkillRows({ required: [1], groups: [{ kind: "REQUIRED", min: 2, ids: [1, 2, 3] }], preferred: [] })).toEqual([
      { skillId: 1, kind: "REQUIRED", groupNo: null, groupMin: null },
      { skillId: 2, kind: "REQUIRED", groupNo: null, groupMin: null },
      { skillId: 3, kind: "REQUIRED", groupNo: null, groupMin: null },
    ]);
  });

  it("두 묶음에 같은 기술이 있으면 먼저 나온 묶음이 차지, 단독 우대는 묶음에 밀린다", () => {
    const rows = buildSkillRows({
      required: [],
      groups: [
        { kind: "REQUIRED", min: 1, ids: [1, 2] },
        { kind: "PREFERRED", min: 1, ids: [2, 3, 4] },
      ],
      preferred: [3, 9],
    });
    expect(rows).toEqual([
      { skillId: 1, kind: "REQUIRED", groupNo: 1, groupMin: 1 },
      { skillId: 2, kind: "REQUIRED", groupNo: 1, groupMin: 1 },
      { skillId: 3, kind: "PREFERRED", groupNo: 2, groupMin: 1 },
      { skillId: 4, kind: "PREFERRED", groupNo: 2, groupMin: 1 },
      { skillId: 9, kind: "PREFERRED", groupNo: null, groupMin: null },
    ]);
  });

  it("묶음이 사라지면 번호를 건너뛰지 않는다", () => {
    const rows = buildSkillRows({
      required: [1, 2],
      groups: [
        { kind: "REQUIRED", min: 1, ids: [1, 2] },
        { kind: "PREFERRED", min: 1, ids: [5, 6] },
      ],
      preferred: [],
    });
    expect(rows.filter((r) => r.groupNo !== null).map((r) => r.groupNo)).toEqual([1, 1]);
  });
});

describe("draftSkillsFromRows", () => {
  it("저장된 행 → 단독 필수·우대 + 묶음 (수정 폼 왕복)", () => {
    const rows = [
      { name: "React", kind: "REQUIRED" as const, groupNo: null, groupMin: null },
      { name: "PHP", kind: "REQUIRED" as const, groupNo: 1, groupMin: 1 },
      { name: "Node.js", kind: "REQUIRED" as const, groupNo: 1, groupMin: 1 },
      { name: "AWS", kind: "PREFERRED" as const, groupNo: 2, groupMin: 2 },
      { name: "Docker", kind: "PREFERRED" as const, groupNo: 2, groupMin: 2 },
      { name: "K8s", kind: "PREFERRED" as const, groupNo: 2, groupMin: 2 },
      { name: "Git", kind: "PREFERRED" as const, groupNo: null, groupMin: null },
    ];
    const d = draftSkillsFromRows(rows);
    expect(d).toEqual({
      requiredSkills: ["React"],
      preferredSkills: ["Git"],
      skillGroups: [
        { kind: "REQUIRED", min: 1, skills: ["PHP", "Node.js"] },
        { kind: "PREFERRED", min: 2, skills: ["AWS", "Docker", "K8s"] },
      ],
    });
    expect(parseSkillGroups(formatSkillGroups(d.skillGroups))).toEqual({ ok: true, groups: d.skillGroups });
  });
});
