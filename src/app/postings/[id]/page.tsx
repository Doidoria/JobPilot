import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeadlineBadge, SkillChip, StatusBadge } from "@/components/postings/badges";
import { MatchSection } from "@/components/postings/match-section";
import { subButtonClass } from "@/components/postings/styles";
import { todayKst } from "@/lib/date";
import { careerLabel, deadlineInfo } from "@/lib/postings/format";
import { EMPLOYMENT_TYPE_LABELS } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { calcMatch } from "@/lib/matching";
import { getPosting, type PostingSkillItem } from "@/server/postings/queries";
import { getOwnedLevels } from "@/server/skills/user-skills";
import { listInterviewQuestions } from "@/server/postings/interview-questions";
import { DeleteButton } from "./delete-button";
import { InterviewSection } from "./interview-section";

export default function PostingDetailPage({ params }: PageProps<"/postings/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <nav className="flex items-center gap-3 text-sm text-neutral-600 dark:text-neutral-400">
        <Link href="/postings" className="underline">
          ← 내 공고
        </Link>
      </nav>
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        {params.then(({ id }) => (
          <PostingDetail id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function PostingDetail({ id }: { id: string }) {
  const user = await requireUser();
  const posting = await getPosting(user.id, id);
  // 다른 사용자의 공고도 "존재하지 않음"으로 응답 (존재 여부를 노출하지 않음)
  if (!posting) notFound();

  const [owned, questions] = await Promise.all([getOwnedLevels(user.id), listInterviewQuestions(user.id, posting.id)]);
  const match = calcMatch(posting.skills, owned);
  const required = posting.skills.filter((s) => s.kind === "REQUIRED");
  const preferred = posting.skills.filter((s) => s.kind === "PREFERRED");

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-neutral-500">{posting.company}</p>
        <h1 className="text-2xl font-bold">{posting.title}</h1>
        <div className="flex items-center gap-2">
          <StatusBadge status={posting.status} />
          <DeadlineBadge info={deadlineInfo(posting.deadline, todayKst())} />
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-4 dark:border-neutral-800">
        <Info label="고용형태" value={posting.employmentType ? EMPLOYMENT_TYPE_LABELS[posting.employmentType] : "미기재"} />
        <Info label="경력" value={careerLabel(posting.careerMin, posting.careerMax)} />
        <Info label="마감일" value={posting.deadline ?? "상시"} />
        <Info
          label="등록일"
          value={new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }).format(posting.createdAt)}
        />
      </dl>

      <MatchSection match={match} hasOwnedSkills={owned.size > 0} />

      <SkillSection title="필수 기술" items={required} empty="명시된 필수 기술이 없어요." />
      <SkillSection title="우대 기술" items={preferred} empty="명시된 우대 기술이 없어요." />

      {posting.summary && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">주요 업무</h2>
          <p className="whitespace-pre-line text-sm text-neutral-700 dark:text-neutral-300">{posting.summary}</p>
        </section>
      )}

      <InterviewSection postingId={posting.id} questions={questions} />

      <details className="rounded-xl border border-neutral-200 p-4 text-sm dark:border-neutral-800">
        <summary className="cursor-pointer font-semibold">공고 원문</summary>
        <pre className="mt-3 max-h-[480px] overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-neutral-700 dark:text-neutral-300">
          {posting.rawText}
        </pre>
      </details>

      <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <Link href={`/postings/${posting.id}/edit`} className={subButtonClass}>
          수정
        </Link>
        <DeleteButton postingId={posting.id} />
      </div>

    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function SkillSection({ title, items, empty }: { title: string; items: PostingSkillItem[]; empty: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">
        {title} <span className="font-normal text-neutral-500">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-neutral-500">{empty}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((s) => (
            <SkillChip key={s.id} name={s.name} kind={s.kind} />
          ))}
        </div>
      )}
    </section>
  );
}
