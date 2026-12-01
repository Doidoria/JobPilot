import { describe, expect, it } from "vitest";
import { todayKst } from "./date";

describe("todayKst", () => {
  it("UTC 15:00부터는 한국 시간으로 다음 날", () => {
    expect(todayKst(new Date("2026-12-01T14:59:59Z"))).toBe("2026-12-01");
    expect(todayKst(new Date("2026-12-01T15:00:00Z"))).toBe("2026-12-02");
  });

  it("연말에도 YYYY-MM-DD 형식", () => {
    expect(todayKst(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
  });
});
