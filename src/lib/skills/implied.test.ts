import { describe, expect, it } from "vitest";
import { impliedLevels } from "./implied";

describe("impliedLevels", () => {
  it("Spring Boot → Spring, Next.js → React (같은 레벨)", () => {
    const r = impliedLevels([
      { name: "Spring Boot", level: 2 },
      { name: "Next.js", level: 3 },
    ]);
    expect(Object.fromEntries(r)).toEqual({ Spring: 2, React: 3 });
  });
  it("직접 보유한 기술은 덮어쓰지 않는다", () => {
    const r = impliedLevels([
      { name: "Spring Boot", level: 3 },
      { name: "Spring", level: 1 },
    ]);
    expect(r.has("Spring")).toBe(false);
  });
  it("여러 경로면 가장 높은 레벨", () => {
    const r = impliedLevels([
      { name: "NestJS", level: 1 },
      { name: "Express", level: 3 },
    ]);
    expect(r.get("Node.js")).toBe(3);
  });
  it("MySQL → SQL (반대 방향은 없음)", () => {
    expect(Object.fromEntries(impliedLevels([{ name: "MySQL", level: 2 }]))).toEqual({ SQL: 2 });
    expect(impliedLevels([{ name: "SQL", level: 3 }]).size).toBe(0);
  });
  it("관계가 없으면 비어 있다", () => {
    expect(impliedLevels([{ name: "Java", level: 2 }]).size).toBe(0);
  });
});
