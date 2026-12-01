import type { PostingStatus } from "@/db/schema";

/** 칸반 열 순서 */
export const POSTING_STATUSES = [
  "INTERESTED",
  "APPLIED",
  "DOCUMENT_PASSED",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
] as const satisfies readonly PostingStatus[];

export function isPostingStatus(value: string): value is PostingStatus {
  return (POSTING_STATUSES as readonly string[]).includes(value);
}

export const POSTING_STATUS_LABELS: Record<PostingStatus, string> = {
  INTERESTED: "관심",
  APPLIED: "지원 완료",
  DOCUMENT_PASSED: "서류 합격",
  INTERVIEW: "면접",
  ACCEPTED: "최종 합격",
  REJECTED: "불합격",
};

export const POSTING_STATUS_STYLES: Record<PostingStatus, string> = {
  INTERESTED: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  APPLIED: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  DOCUMENT_PASSED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  INTERVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  ACCEPTED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
};

export type DeadlineInfo = { label: string; urgent: boolean; closed: boolean };

/** 마감일(YYYY-MM-DD)과 오늘(KST, YYYY-MM-DD) → D-day 표시 */
export function deadlineInfo(deadline: string | null, today: string): DeadlineInfo {
  if (!deadline) return { label: "상시", urgent: false, closed: false };
  const days = Math.round((Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days < 0) return { label: "마감", urgent: false, closed: true };
  if (days === 0) return { label: "D-Day", urgent: true, closed: false };
  return { label: `D-${days}`, urgent: days <= 3, closed: false };
}

export function careerLabel(min: number | null, max: number | null): string {
  if (min === null && max === null) return "미기재";
  if (min === 0 && max === null) return "신입 가능";
  if (min === 0 && max === 0) return "신입";
  if (min !== null && max !== null) return min === max ? `${min}년` : `${min}~${max}년`;
  if (min !== null) return `${min}년 이상`;
  return `${max}년 이하`;
}

/** 면접 날짜 → "D-3" / "D-Day" / "지남" (마감 표시와 달리 지난 날짜는 "마감"이 아니라 "지남") */
export function interviewLabel(interviewOn: string, today: string): string {
  const info = deadlineInfo(interviewOn, today);
  return info.closed ? "지남" : info.label;
}
