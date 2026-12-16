"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changePostingStatusAction } from "@/app/actions/posting-manage";
import { DeadlineBadge } from "@/components/postings/badges";
import { compactSelectClass } from "@/components/postings/styles";
import type { PostingStatus } from "@/db/schema";
import { DRAG_MIME, type DragPayload } from "./board-column";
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
    <li
      draggable
      data-testid={`card-${card.id}`}
      onDragStart={(e) => {
        const payload: DragPayload = { id: card.id, from: card.status };
        e.dataTransfer.setData(DRAG_MIME, JSON.stringify(payload));
        e.dataTransfer.effectAllowed = "move";
      }}
      className="flex cursor-grab flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-3 text-sm shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing dark:border-neutral-800 dark:bg-neutral-950"
    >
      <Link href={`/postings/${card.id}`} draggable={false} className="flex flex-col gap-0.5 hover:underline">
        <span className="text-xs text-neutral-500">{card.company}</span>
        <span className="line-clamp-2 font-medium">{card.title}</span>
      </Link>
      <div className="flex items-center justify-between gap-2">
        <DeadlineBadge info={card.deadline} />
        <select
          aria-label={`${card.title} 상태 변경`}
          value={card.status}
          disabled={pending}
          onChange={(e) => onChange(e.target.value)}
          className={`${compactSelectClass} max-w-[7.5rem]`}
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
