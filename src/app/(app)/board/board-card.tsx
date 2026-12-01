"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changePostingStatusAction } from "@/app/actions/posting-manage";
import { DeadlineBadge } from "@/components/postings/badges";
import type { PostingStatus } from "@/db/schema";
import { POSTING_STATUS_LABELS, POSTING_STATUSES, type DeadlineInfo } from "@/lib/postings/format";

export type BoardCardData = {
  id: string;
  company: string;
  title: string;
  status: PostingStatus;
  deadline: DeadlineInfo;
};

export function BoardCard({ card }: { card: BoardCardData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onChange(next: string) {
    setError(null);
    startTransition(async () => {
      const result = await changePostingStatusAction(card.id, next);
      if (result.ok) router.refresh();
      else setError(result.message);
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-800">
      <Link href={`/postings/${card.id}`} className="flex flex-col gap-0.5 hover:underline">
        <span className="text-xs text-neutral-500">{card.company}</span>
        <span className="font-medium">{card.title}</span>
      </Link>
      <div className="flex items-center justify-between gap-2">
        <DeadlineBadge info={card.deadline} />
        <select
          aria-label={`${card.title} 상태 변경`}
          value={card.status}
          disabled={pending}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-md border border-neutral-300 bg-transparent px-1.5 py-1 text-xs disabled:opacity-50 dark:border-neutral-700"
        >
          {POSTING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {POSTING_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </li>
  );
}
