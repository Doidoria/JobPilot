import { describe, expect, it } from "vitest";
import { createSourceToken, verifySourceToken } from "./source-token";

const HASH = `img:${"a".repeat(64)}`;

describe("source token (이미지 출처 서명)", () => {
  it("같은 사용자는 검증을 통과하고 해시를 돌려받는다", () => {
    expect(verifySourceToken("u1", createSourceToken("u1", HASH))).toBe(HASH);
  });

  it("다른 사용자 id로는 거부한다 (토큰 재사용 방지)", () => {
    expect(verifySourceToken("u2", createSourceToken("u1", HASH))).toBeNull();
  });

  it("해시를 바꾸면 거부한다", () => {
    const token = createSourceToken("u1", HASH);
    const forged = token.replace(HASH, `img:${"b".repeat(64)}`);
    expect(verifySourceToken("u1", forged)).toBeNull();
  });

  it("서명을 바꾸거나 잘라도 거부한다", () => {
    const token = createSourceToken("u1", HASH);
    expect(verifySourceToken("u1", `${token}x`)).toBeNull();
    expect(verifySourceToken("u1", token.slice(0, -2))).toBeNull();
  });

  it("형식이 이상한 토큰은 거부한다", () => {
    expect(verifySourceToken("u1", "")).toBeNull();
    expect(verifySourceToken("u1", "nodot")).toBeNull();
    expect(verifySourceToken("u1", ".sig")).toBeNull();
  });

  it("img: 해시가 아니면(텍스트 해시 등) 서명이 맞아도 거부한다", () => {
    expect(verifySourceToken("u1", createSourceToken("u1", "a".repeat(64)))).toBeNull();
    expect(verifySourceToken("u1", createSourceToken("u1", "img:short"))).toBeNull();
  });
});
