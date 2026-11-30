import type { PostingSkillKind, PostingStatus } from "@/db/schema";
import { POSTING_STATUS_LABELS, POSTING_STATUS_STYLES, type DeadlineInfo } from "@/lib/postings/format";

export function StatusBadge({ status }: { status: PostingStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${POSTING_STATUS_STYLES[status]}`}>
      {POSTING_STATUS_LABELS[status]}
    </span>
  );
}

export function DeadlineBadge({ info }: { info: DeadlineInfo }) {
  const style = info.closed
    ? "text-neutral-400 line-through"
    : info.urgent
      ? "font-semibold text-red-600"
      : "text-neutral-600 dark:text-neutral-400";
  return <span className={`text-xs ${style}`}>{info.label}</span>;
}

export function SkillChip({ name, kind }: { name: string; kind: PostingSkillKind }) {
  const style =
    kind === "REQUIRED"
      ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
      : "border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300";
  return <span className={`rounded-md border px-2 py-0.5 text-xs ${style}`}>{name}</span>;
}
