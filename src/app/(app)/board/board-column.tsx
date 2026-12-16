"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type DragEvent, type ReactNode } from "react";
import { changePostingStatusAction } from "@/app/actions/posting-manage";
import type { PostingStatus } from "@/db/schema";

// 마우스 드래그 앤 드롭(HTML5, 라이브러리 없음). 터치 기기는 카드의 상태 선택 메뉴를 쓴다.
export const DRAG_MIME = "application/x-jobpilot-posting";

export type DragPayload = { id: string; from: PostingStatus };

export function BoardColumn({ status, header, children }: { status: PostingStatus; header: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function accepts(e: DragEvent) {
    return e.dataTransfer.types.includes(DRAG_MIME);
  }

  function onDrop(e: DragEvent) {
    setOver(false);
    if (!accepts(e)) return;
    e.preventDefault();
    let payload: DragPayload;
    try {
      payload = JSON.parse(e.dataTransfer.getData(DRAG_MIME)) as DragPayload;
    } catch {
      return;
    }
    if (typeof payload.id !== "string" || payload.from === status) return;
    setError(null);
    startTransition(async () => {
      // 값은 서버가 다시 검증한다 (소유 확인·상태 값 확인)
      const result = await changePostingStatusAction(payload.id, status);
      if (result.ok) router.refresh();
      else setError(result.message);
    });
  }

  return (
    <section
      aria-label={status}
      data-testid={`column-${status}`}
      onDragOver={(e) => {
        if (!accepts(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={onDrop}
      className={`flex snap-start flex-col gap-3 rounded-xl p-3 transition-colors ${
        over ? "bg-indigo-50 ring-2 ring-indigo-400 dark:bg-indigo-950/40" : "bg-neutral-200/50 dark:bg-neutral-900"
      } ${pending ? "opacity-70" : ""}`}
    >
      {header}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <ul className="flex min-h-12 flex-col gap-2">{children}</ul>
    </section>
  );
}
