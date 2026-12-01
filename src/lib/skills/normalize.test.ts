import { describe, expect, it } from "vitest";
import { normalizeSkillKey } from "./normalize";

describe("normalizeSkillKey", () => {
  it("표기 차이를 같은 키로 만든다", () => {
    const keys = ["React.js", "ReactJS", "react js", "REACT-JS", "React_JS"].map(normalizeSkillKey);
    expect(new Set(keys)).toEqual(new Set(["reactjs"]));
    expect(normalizeSkillKey("Spring Boot")).toBe("springboot");
    expect(normalizeSkillKey("spring-boot")).toBe("springboot");
    expect(normalizeSkillKey("SpringBoot")).toBe("springboot");
    expect(normalizeSkillKey("CI/CD")).toBe("cicd");
  });

  it("C++, C# 처럼 기호가 의미를 가지면 보존한다", () => {
    expect(normalizeSkillKey("C++")).toBe("c++");
    expect(normalizeSkillKey("C#")).toBe("c#");
    expect(normalizeSkillKey("C++")).not.toBe(normalizeSkillKey("C"));
  });

  it("전각 문자는 NFKC로 반각화한다", () => {
    expect(normalizeSkillKey("ＲＥＡＣＴ")).toBe("react");
  });

  it("한글 별칭은 그대로 둔다", () => {
    expect(normalizeSkillKey("리액트")).toBe("리액트");
    expect(normalizeSkillKey("스프링 부트")).toBe("스프링부트");
  });

  it("공백뿐이거나 기호뿐이면 빈 문자열", () => {
    expect(normalizeSkillKey("   ")).toBe("");
    expect(normalizeSkillKey(".-_")).toBe("");
  });
});
