import type { PostingSkillKind, PostingStatus } from "@/db/schema";
import { POSTING_STATUS_LABELS, POSTING_STATUS_STYLES, type DeadlineInfo } from "@/lib/postings/format";

export function StatusBadge({ status }: { status: PostingStatus }) {
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium ${POSTING_STATUS_STYLES[status]}`}>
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
      ? "border-indigo-200 bg-indigo-50 font-medium text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200"
      : "border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-transparent dark:text-neutral-400";
  return <span className={`rounded-md border px-2 py-0.5 text-xs ${style}`}>{name}</span>;
}
