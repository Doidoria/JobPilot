import { describe, expect, it } from "vitest";
import { loginPath, safeReturnPath } from "./return-path";

describe("safeReturnPath", () => {
  it("허용한 경로만 그대로 돌려준다", () => {
    expect(safeReturnPath("/postings/new")).toBe("/postings/new");
  });

  it.each([undefined, null, "", "https://evil.example", "//evil.example", "/postings/new/../..", "/\\evil.example", ["/postings/new"]])(
    "%j → 기본 화면",
    (value) => expect(safeReturnPath(value)).toBe("/dashboard"),
  );

  it("로그인 주소에 돌아갈 경로를 붙인다", () => {
    expect(loginPath()).toBe("/login");
    expect(loginPath("/postings/new")).toBe("/login?next=%2Fpostings%2Fnew");
  });
});
