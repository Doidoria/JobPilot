/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayKst(now: Date = new Date()): string {
  // en-CA 로케일은 YYYY-MM-DD 형식으로 출력된다
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
