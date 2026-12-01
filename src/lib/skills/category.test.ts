import { describe, expect, it } from "vitest";
import { ASSIGNABLE_CATEGORIES, isSkillCategory } from "./category";

describe("skill category", () => {
  it("유효한 분류만 통과", () => {
    expect(isSkillCategory("BACKEND")).toBe(true);
    expect(isSkillCategory("ETC")).toBe(true);
    expect(isSkillCategory("nope")).toBe(false);
    expect(isSkillCategory("toString")).toBe(false); // 프로토타입 키 거부
  });
  it("정리 화면 선택지에는 ETC가 없다", () => {
    expect(ASSIGNABLE_CATEGORIES).not.toContain("ETC");
    expect(ASSIGNABLE_CATEGORIES).toHaveLength(9);
  });
});
