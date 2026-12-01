import { describe, expect, it } from "vitest";
import { careerLabel, deadlineInfo, interviewLabel, isPostingStatus } from "./format";

describe("deadlineInfo", () => {
  const today = "2026-12-01";

  it("마감일이 없으면 상시", () => {
    expect(deadlineInfo(null, today)).toEqual({ label: "상시", urgent: false, closed: false });
  });

  it("당일은 D-Day, 긴급", () => {
    expect(deadlineInfo("2026-12-01", today)).toEqual({ label: "D-Day", urgent: true, closed: false });
  });

  it("D-3까지는 긴급, D-4부터는 아니다", () => {
    expect(deadlineInfo("2026-12-04", today)).toMatchObject({ label: "D-3", urgent: true });
    expect(deadlineInfo("2026-12-05", today)).toMatchObject({ label: "D-4", urgent: false });
  });

  it("지난 날짜는 마감", () => {
    expect(deadlineInfo("2026-11-30", today)).toEqual({ label: "마감", urgent: false, closed: true });
  });

  it("달·연도가 바뀌어도 날짜 차이를 정확히 계산한다", () => {
    expect(deadlineInfo("2027-01-02", "2026-12-30").label).toBe("D-3");
    expect(deadlineInfo("2028-03-01", "2028-02-28").label).toBe("D-2"); // 윤년
  });
});

describe("careerLabel", () => {
  it.each([
    [null, null, "미기재"],
    [0, null, "신입 가능"],
    [0, 0, "신입"],
    [3, null, "3년 이상"],
    [3, 5, "3~5년"],
    [3, 3, "3년"],
    [null, 2, "2년 이하"],
  ])("min=%s max=%s → %s", (min, max, expected) => {
    expect(careerLabel(min, max)).toBe(expected);
  });
});

describe("isPostingStatus", () => {
  it("허용된 상태만 true", () => {
    expect(isPostingStatus("INTERVIEW")).toBe(true);
    expect(isPostingStatus("interview")).toBe(false);
    expect(isPostingStatus("HIRED")).toBe(false);
    expect(isPostingStatus("")).toBe(false);
  });
});

describe("interviewLabel", () => {
  it("미래는 D-day, 지난 날짜는 '마감'이 아니라 '지남'", () => {
    expect(interviewLabel("2026-12-04", "2026-12-01")).toBe("D-3");
    expect(interviewLabel("2026-12-01", "2026-12-01")).toBe("D-Day");
    expect(interviewLabel("2026-11-28", "2026-12-01")).toBe("지남");
  });
});
