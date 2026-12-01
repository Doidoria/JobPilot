import { Suspense } from "react";
import Link from "next/link";
import { DeadlineBadge, SkillChip, StatusBadge } from "@/components/postings/badges";
import { todayKst } from "@/lib/date";
import { deadlineInfo } from "@/lib/postings/format";
import { requireUser } from "@/lib/session";
import { listPostings, POSTING_LIST_LIMIT } from "@/server/postings/queries";

const SKILLS_PREVIEW = 6;

export default function PostingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">내 공고</h1>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/board" className="text-neutral-600 underline dark:text-neutral-400">
            지원 현황
          </Link>
          <Link href="/dashboard" className="text-neutral-600 underline dark:text-neutral-400">
            대시보드
          </Link>
          <Link
            href="/postings/new"
            className="rounded-lg bg-neutral-900 px-3 py-1.5 font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            공고 등록
          </Link>
        </div>
      </header>
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <PostingList />
      </Suspense>
    </main>
  );
}

async function PostingList() {
  const user = await requireUser();
  const items = await listPostings(user.id);
  const today = todayKst();

  if (items.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-neutral-300 p-10 text-center text-sm text-neutral-500 dark:border-neutral-700">
        아직 등록한 공고가 없어요.{" "}
        <Link href="/postings/new" className="underline">
          첫 공고를 등록해 보세요.
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <p className="text-xs text-neutral-500">
        {items.length}개{items.length === POSTING_LIST_LIMIT ? ` (최근 ${POSTING_LIST_LIMIT}개까지 표시)` : ""}
      </p>
      <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {items.map((p) => {
          const extra = p.requiredSkills.length - SKILLS_PREVIEW;
          return (
            <li key={p.id}>
              <Link href={`/postings/${p.id}`} className="flex flex-col gap-2 p-4 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-neutral-500">{p.company}</p>
                    <p className="truncate font-medium">{p.title}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <DeadlineBadge info={deadlineInfo(p.deadline, today)} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>
                {(p.requiredSkills.length > 0 || p.preferredCount > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.requiredSkills.slice(0, SKILLS_PREVIEW).map((s) => (
                      <SkillChip key={s} name={s} kind="REQUIRED" />
                    ))}
                    {extra > 0 && <span className="text-xs text-neutral-500">+{extra}</span>}
                    {p.preferredCount > 0 && <span className="text-xs text-neutral-500">우대 {p.preferredCount}개</span>}
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
