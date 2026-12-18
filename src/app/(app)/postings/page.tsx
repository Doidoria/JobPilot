import { Suspense } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonClass, subButtonClass } from "@/components/postings/styles";
import { PageHeader } from "@/components/shell/page-header";
import { DeadlineBadge, SkillChip, StatusBadge } from "@/components/postings/badges";
import { todayKst } from "@/lib/date";
import { deadlineInfo } from "@/lib/postings/format";
import { requireUser } from "@/lib/session";
import { listPostings, POSTING_LIST_LIMIT } from "@/server/postings/queries";

const SKILLS_PREVIEW = 6;

export default function PostingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <PageHeader
        title="내 공고"
        actions={
          <Link href="/postings/compare" className={subButtonClass}>
            공고 비교
          </Link>
        }
      />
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
      <EmptyState title="아직 등록한 공고가 없어요." description="채용 사이트의 공고 내용을 붙여넣거나 캡처 이미지를 올리면 AI가 정리해 줘요.">
        <Link href="/postings/new" className={buttonClass}>
          첫 공고 등록하기
        </Link>
      </EmptyState>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <p className="text-xs text-neutral-500">
        {items.length}개{items.length === POSTING_LIST_LIMIT ? ` (최근 ${POSTING_LIST_LIMIT}개까지 표시)` : ""}
      </p>
      <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
        {items.map((p) => {
          const extra = p.requiredSkills.length - SKILLS_PREVIEW;
          return (
            <li key={p.id}>
              <Link href={`/postings/${p.id}`} className="flex flex-col gap-2 p-4 transition-colors hover:bg-neutral-50 active:bg-neutral-100 dark:hover:bg-neutral-800/60">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-neutral-500">{p.company}</p>
                    <p className="truncate font-medium">{p.title}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <DeadlineBadge info={deadlineInfo(p.deadline, today)} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>
                {(p.requiredSkills.length > 0 || p.preferredCount > 0 || p.groupCount > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.requiredSkills.slice(0, SKILLS_PREVIEW).map((s) => (
                      <SkillChip key={s} name={s} kind="REQUIRED" />
                    ))}
                    {extra > 0 && <span className="text-xs text-neutral-500">+{extra}</span>}
                    {p.preferredCount > 0 && <span className="text-xs text-neutral-500">우대 {p.preferredCount}개</span>}
                    {p.groupCount > 0 && <span className="text-xs text-neutral-500">선택 묶음 {p.groupCount}개</span>}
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
