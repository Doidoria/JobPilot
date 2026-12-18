import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { buttonClass, subButtonClass } from "@/components/postings/styles";
import { StatusBadge } from "@/components/postings/badges";
import { todayKst } from "@/lib/date";
import { deadlineInfo, POSTING_STATUSES } from "@/lib/postings/format";
import { requireUser } from "@/lib/session";
import { listPostings } from "@/server/postings/queries";
import { BoardColumn } from "./board-column";
import { BoardCard, type BoardCardData } from "./board-card";

export default function BoardPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <PageHeader
        title="지원 현황"
        actions={
          <Link href="/postings" className={subButtonClass}>
            목록으로 보기
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  const user = await requireUser();
  const { items } = await listPostings(user.id);
  const today = todayKst();

  if (items.length === 0) {
    return (
      <EmptyState title="아직 등록한 공고가 없어요." description="공고를 등록하면 관심 → 지원 → 서류 → 면접 → 결과 단계별로 카드가 놓여요. 카드를 끌어서 단계를 옮길 수 있어요.">
        <Link href="/postings/new" className={buttonClass}>
          공고 등록하기
        </Link>
      </EmptyState>
    );
  }

  const cards: BoardCardData[] = items.map((p) => ({
    id: p.id,
    company: p.company,
    title: p.title,
    status: p.status,
    deadline: deadlineInfo(p.deadline, today),
  }));

  return (
    <div className="-mx-4 grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:auto-cols-[16rem] sm:gap-4 sm:px-0 xl:grid-flow-row xl:grid-cols-6 xl:gap-3 xl:overflow-visible">
      {POSTING_STATUSES.map((status) => {
        const column = cards.filter((c) => c.status === status);
        return (
          <BoardColumn
            key={status}
            status={status}
            header={
              <h2 className="flex items-center justify-between text-sm font-semibold">
                <StatusBadge status={status} />
                <span className="text-xs font-normal text-neutral-500">{column.length}</span>
              </h2>
            }
          >
            {column.map((c) => (
              <BoardCard key={c.id} card={c} />
            ))}
          </BoardColumn>
        );
      })}
    </div>
  );
}
