import { describe, expect, it } from "vitest";
import { cleanExtracted, cutFrom, fitToLimit, normalizeText } from "./clean-text";

describe("normalizeText", () => {
  it("줄바꿈·공백·보이지 않는 문자를 정리한다", () => {
    expect(normalizeText("  자격요건\r\n\u200bJava\u00a0 17  \r\n\r\n\r\n\r\n우대사항\t")).toBe("자격요건\nJava 17\n\n우대사항");
  });

  it("태그처럼 보이는 글자는 그대로 둔다", () => {
    expect(normalizeText("List<String> & <b>")).toBe("List<String> & <b>");
  });
});

describe("cleanExtracted", () => {
  it("버튼 글자만 있는 줄을 지우고, 문장 속 글자는 남긴다", () => {
    expect(cleanExtracted("회사\n관심기업\n입사지원\n입사지원 방법: 이메일")).toBe("회사\n입사지원 방법: 이메일");
  });
});

describe("cleanExtracted — 중복 검사", () => {
  it("남은 시간·D-day·조회수가 달라도 같은 공고는 같은 글이 된다", () => {
    const at = (left: string, day: string, views: string) =>
      cleanExtracted(`백엔드 개발자\n${day}\n조회수 ${views}\n남은 기간\n${left}\n마감일\n2027.01.15 23:59\n근무시간\n09:00`);
    expect(at("24일13:37:35", "D-24", "58")).toBe(at("3일 01:02:03", "D-3", "1,204"));
    expect(at("24일13:37:35", "D-24", "58")).toBe("백엔드 개발자\n마감일\n2027.01.15 23:59\n근무시간\n09:00");
  });
});

describe("cutFrom", () => {
  it("맞는 줄부터 버리고, 없으면 그대로", () => {
    expect(cutFrom("기업정보\n마감일\n기업 정보\n사원수", /^기업 정보$/)).toBe("기업정보\n마감일");
    expect(cutFrom("마감일", /^기업 정보$/)).toBe("마감일");
  });
});

describe("fitToLimit", () => {
  it("한도 이하는 그대로", () => {
    expect(fitToLimit("가".repeat(10), 10)).toEqual({ text: "가".repeat(10), truncated: false });
  });

  it("한도를 넘으면 가까운 줄 끝에서 자른다", () => {
    expect(fitToLimit(`${"가".repeat(95)}\n${"나".repeat(20)}`, 100)).toEqual({ text: "가".repeat(95), truncated: true });
    expect(fitToLimit("가".repeat(120), 100)).toEqual({ text: "가".repeat(100), truncated: true });
  });

  it("이모지를 반으로 자르지 않는다", () => {
    expect(fitToLimit(`${"가".repeat(9)}😀`, 10).text).toBe("가".repeat(9));
  });
});
