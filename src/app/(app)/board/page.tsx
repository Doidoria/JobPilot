import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { subButtonClass } from "@/components/postings/styles";
import { StatusBadge } from "@/components/postings/badges";
import { todayKst } from "@/lib/date";
import { deadlineInfo, POSTING_STATUSES } from "@/lib/postings/format";
import { requireUser } from "@/lib/session";
import { listPostings } from "@/server/postings/queries";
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
  const items = await listPostings(user.id);
  const today = todayKst();

  if (items.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        아직 등록한 공고가 없어요.{" "}
        <Link href="/postings/new" className="underline">
          공고 등록하기
        </Link>
      </p>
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
    <div className="-mx-4 grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:auto-cols-[16rem] sm:gap-4 sm:px-0">
      {POSTING_STATUSES.map((status) => {
        const column = cards.filter((c) => c.status === status);
        return (
          <section key={status} aria-label={status} className="flex snap-start flex-col gap-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
            <h2 className="flex items-center justify-between text-sm font-semibold">
              <StatusBadge status={status} />
              <span className="text-xs font-normal text-neutral-500">{column.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {column.map((c) => (
                <BoardCard key={c.id} card={c} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
