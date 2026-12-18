import { describe, expect, it } from "vitest";
import {
  postingDraftSchema,
  rawTextSchema,
  RAW_TEXT_MAX,
  RAW_TEXT_MIN,
  SKILLS_MAX,
  splitLines,
  splitSkills,
  toFieldErrors,
} from "./schema";

const valid = {
  company: "테스트",
  title: "프론트엔드 개발자",
  employmentType: "FULL_TIME" as const,
  careerMin: 0,
  careerMax: null,
  deadline: "2026-12-31",
  summary: "웹 개발",
  location: "서울 강서구",
  workStyle: "HYBRID" as const,
  employmentNote: null,
  careerNote: null,
  hiringSteps: ["서류", "1차 면접"],
  documents: [],
  extraPreferences: [],
  extraRequirements: [],
  requiredSkills: ["React"],
  preferredSkills: [],
  skillGroups: [],
};

describe("splitSkills", () => {
  it("쉼표·줄바꿈으로 나누고 공백·빈 값을 정리한다", () => {
    expect(splitSkills("React, Spring Boot\nDocker,, ")).toEqual(["React", "Spring Boot", "Docker"]);
  });

  it("대소문자만 다른 중복은 먼저 나온 것만 남긴다", () => {
    expect(splitSkills("React, react, REACT, Vue")).toEqual(["React", "Vue"]);
  });

  it("빈 입력은 빈 배열", () => {
    expect(splitSkills("  ")).toEqual([]);
  });
});

describe("rawTextSchema", () => {
  it("앞뒤 공백을 자르고 최소 길이를 검사한다", () => {
    expect(rawTextSchema.safeParse("a".repeat(RAW_TEXT_MIN - 1)).success).toBe(false);
    expect(rawTextSchema.safeParse(` ${"a".repeat(RAW_TEXT_MIN)} `).success).toBe(true);
    // 공백으로 길이를 채워도 통과하지 못한다
    expect(rawTextSchema.safeParse(`${" ".repeat(100)}짧음`).success).toBe(false);
  });

  it("최대 길이를 넘으면 실패", () => {
    expect(rawTextSchema.safeParse("a".repeat(RAW_TEXT_MAX)).success).toBe(true);
    expect(rawTextSchema.safeParse("a".repeat(RAW_TEXT_MAX + 1)).success).toBe(false);
  });
});

describe("postingDraftSchema", () => {
  it("올바른 입력은 통과", () => {
    expect(postingDraftSchema.safeParse(valid).success).toBe(true);
  });

  it("회사명·제목은 비어 있으면 안 된다", () => {
    expect(postingDraftSchema.safeParse({ ...valid, company: "  " }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
  });

  it("최대 경력이 최소 경력보다 작으면 careerMax 오류", () => {
    const r = postingDraftSchema.safeParse({ ...valid, careerMin: 5, careerMax: 2 });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error).careerMax).toContain("최소 경력");
  });

  it("경력은 0~30의 정수", () => {
    expect(postingDraftSchema.safeParse({ ...valid, careerMin: -1 }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, careerMin: 31 }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, careerMin: 1.5 }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, careerMin: Number.NaN }).success).toBe(false);
  });

  it("마감일은 실제 존재하는 날짜여야 한다", () => {
    expect(postingDraftSchema.safeParse({ ...valid, deadline: "2026-02-30" }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, deadline: "2026-13-01" }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, deadline: "2026/12/31" }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, deadline: "2028-02-29" }).success).toBe(true);
    expect(postingDraftSchema.safeParse({ ...valid, deadline: null }).success).toBe(true);
  });

  it("고용형태는 정해진 값만", () => {
    expect(postingDraftSchema.safeParse({ ...valid, employmentType: "PART_TIME" }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, employmentType: null }).success).toBe(true);
  });

  it("기술은 개수·길이 제한이 있다", () => {
    const many = Array.from({ length: SKILLS_MAX + 1 }, (_, i) => `skill${i}`);
    expect(postingDraftSchema.safeParse({ ...valid, requiredSkills: many }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, requiredSkills: ["a".repeat(51)] }).success).toBe(false);
  });

  it("toFieldErrors는 필드마다 첫 오류만 남긴다", () => {
    const r = postingDraftSchema.safeParse({ ...valid, company: "", title: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(toFieldErrors(r.error)).sort()).toEqual(["company", "title"]);
  });
});

describe("postingDraftSchema — 기술 묶음", () => {
  it("필요 개수는 멤버 수보다 작아야 한다", () => {
    const ok = postingDraftSchema.safeParse({ ...valid, skillGroups: [{ kind: "REQUIRED", min: 1, skills: ["PHP", "Node.js"] }] });
    expect(ok.success).toBe(true);
    const bad = postingDraftSchema.safeParse({ ...valid, skillGroups: [{ kind: "REQUIRED", min: 2, skills: ["PHP", "Node.js"] }] });
    expect(bad.success).toBe(false);
  });
});

describe("splitLines — 한 줄에 하나 목록", () => {
  it("CRLF·빈 줄·글머리표·중복 정리", () => {
    expect(splitLines("• 서류전형\r\n\r\n- 1차 면접\n2차 면접\n2차 면접\n  ")).toEqual(["서류전형", "1차 면접", "2차 면접"]);
  });

  it("목록 한도 초과는 오류", () => {
    const many = Array.from({ length: 16 }, (_, i) => `항목${i}`);
    expect(postingDraftSchema.safeParse({ ...valid, documents: many }).success).toBe(false);
    expect(postingDraftSchema.safeParse({ ...valid, workStyle: "OFFICE" }).success).toBe(false);
  });
});
