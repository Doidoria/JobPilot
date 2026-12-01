import { describe, expect, it } from "vitest";
import { MEMO_MAX, notesSchema } from "./notes";

describe("notesSchema", () => {
  it("빈 값은 null로 변환", () => {
    expect(notesSchema.parse({ memo: "  ", interviewOn: "" })).toEqual({ memo: null, interviewOn: null });
  });
  it("메모는 trim, 날짜는 그대로", () => {
    expect(notesSchema.parse({ memo: " 면접관: 김팀장 ", interviewOn: "2026-12-10" })).toEqual({ memo: "면접관: 김팀장", interviewOn: "2026-12-10" });
  });
  it("CRLF는 LF로 정규화", () => {
    expect(notesSchema.parse({ memo: "a\r\nb", interviewOn: "" }).memo).toBe("a\nb");
  });
  it("존재하지 않는 날짜·형식 오류 거부", () => {
    expect(notesSchema.safeParse({ memo: "", interviewOn: "2026-02-30" }).success).toBe(false);
    expect(notesSchema.safeParse({ memo: "", interviewOn: "12/10" }).success).toBe(false);
  });
  it("메모 최대 길이", () => {
    expect(notesSchema.safeParse({ memo: "a".repeat(MEMO_MAX), interviewOn: "" }).success).toBe(true);
    expect(notesSchema.safeParse({ memo: "a".repeat(MEMO_MAX + 1), interviewOn: "" }).success).toBe(false);
  });
});
