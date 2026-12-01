import { describe, expect, it } from "vitest";
import { hashRawText, normalizeRawText } from "./hash";

describe("normalizeRawText", () => {
  it("줄바꿈 방식·연속 공백·빈 줄 차이를 없앤다", () => {
    expect(normalizeRawText("a  b\r\n\r\n  c \r\n")).toBe("a b\nc");
    expect(normalizeRawText("a\rb")).toBe("a\nb");
  });

  it("전각 문자는 NFKC로 정규화한다", () => {
    expect(normalizeRawText("ＡＢＣ")).toBe("ABC");
  });
});

describe("hashRawText", () => {
  it("서식만 다른 같은 공고는 같은 해시", () => {
    expect(hashRawText("React 개발자\n우대: Docker")).toBe(hashRawText("  React  개발자 \r\n\r\n우대: Docker  "));
  });

  it("내용이 다르면 다른 해시", () => {
    expect(hashRawText("React 개발자")).not.toBe(hashRawText("Vue 개발자"));
  });

  it("64자리 16진수(SHA-256)", () => {
    expect(hashRawText("x")).toMatch(/^[0-9a-f]{64}$/);
  });
});
