import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiUsageNote } from "@/components/ai-usage-note";
import { BackLink } from "@/components/shell/page-header";
import { DeadlineBadge, SkillChip, StatusBadge } from "@/components/postings/badges";
import { MatchSection } from "@/components/postings/match-section";
import { cardClass, cardTitleClass, subButtonClass } from "@/components/postings/styles";
import { todayKst } from "@/lib/date";
import { careerLabel, deadlineInfo, interviewLabel } from "@/lib/postings/format";
import { EMPLOYMENT_TYPE_LABELS, WORK_STYLE_LABELS } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { calcMatch } from "@/lib/matching";
import { getPosting, type PostingSkillItem } from "@/server/postings/queries";
import { getOwnedLevels } from "@/server/skills/user-skills";
import { listInterviewQuestions } from "@/server/postings/interview-questions";
import { DeleteButton } from "./delete-button";
import { InterviewSection } from "./interview-section";
import { NotesSection } from "./notes-section";

// AI 호출(이미지 분석은 출력이 길다)이 Vercel 기본 함수 시간보다 오래 걸릴 수 있어 늘린다. OpenAI 타임아웃은 45초
export const maxDuration = 60;

export default function PostingDetailPage({ params }: PageProps<"/postings/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <BackLink href="/postings">내 공고</BackLink>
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
  const required = posting.skills.filter((s) => s.kind === "REQUIRED" && s.groupNo === null);
  const preferred = posting.skills.filter((s) => s.kind === "PREFERRED" && s.groupNo === null);
  const hasRequiredGroup = posting.skills.some((s) => s.kind === "REQUIRED" && s.groupNo !== null);
  const hasPreferredGroup = posting.skills.some((s) => s.kind === "PREFERRED" && s.groupNo !== null);

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-sm text-neutral-500">{posting.company}</p>
          <h1 className="break-words text-xl font-bold sm:text-2xl">{posting.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={posting.status} />
            <DeadlineBadge info={deadlineInfo(posting.deadline, todayKst())} />
            {posting.interviewOn && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300" data-testid="interview-badge">
                면접 {posting.interviewOn} · {interviewLabel(posting.interviewOn, todayKst())}
              </span>
            )}
          </div>
        </div>
        <Link href={`/postings/${posting.id}/edit`} className={subButtonClass}>
          수정
        </Link>
      </header>

      <div className={`flex flex-col gap-4 ${cardClass}`} data-testid="posting-info">
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <Info label="고용형태" value={posting.employmentType ? EMPLOYMENT_TYPE_LABELS[posting.employmentType] : "미기재"} />
          <Info label="경력" value={careerLabel(posting.careerMin, posting.careerMax)} />
          <Info label="마감일" value={posting.deadline ?? "상시"} />
          <Info label="근무지" value={posting.location ?? "미기재"} />
          <Info label="근무 형태" value={posting.workStyle ? WORK_STYLE_LABELS[posting.workStyle] : "미기재"} />
          <Info label="등록일" value={todayKst(posting.createdAt)} />
        </dl>
        {(posting.employmentNote || posting.careerNote) && (
          <ul className="flex flex-col gap-1 border-t border-neutral-100 pt-3 text-sm text-neutral-700 dark:border-neutral-800 dark:text-neutral-300">
            {posting.employmentNote && (
              <li>
                <span className="mr-2 text-xs text-neutral-500">고용 조건</span>
                {posting.employmentNote}
              </li>
            )}
            {posting.careerNote && (
              <li>
                <span className="mr-2 text-xs text-neutral-500">경력 인정</span>
                {posting.careerNote}
              </li>
            )}
          </ul>
        )}
      </div>

      <MatchSection match={match} hasOwnedSkills={owned.size > 0} />

      <div className={`flex flex-col gap-5 ${cardClass}`}>
        {/* 묶음 안에만 기술이 있는 공고에서 "필수 기술이 없어요"로 오해하지 않게 문구를 나눈다 */}
        <SkillSection
          title="필수 기술"
          items={required}
          empty={hasRequiredGroup ? "단독 필수 기술은 없어요. 아래 기술 묶음을 확인하세요." : "명시된 필수 기술이 없어요."}
        />
        <SkillSection
          title="우대 기술"
          items={preferred}
          empty={hasPreferredGroup ? "단독 우대 기술은 없어요. 아래 기술 묶음을 확인하세요." : "명시된 우대 기술이 없어요."}
        />
        {match.groups.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className={cardTitleClass}>
              기술 묶음 <span className="font-normal text-neutral-500">{match.groups.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {match.groups.map((g) => (
                <li key={g.groupNo} className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {g.kind === "REQUIRED" ? "필수" : "우대"} · 이 중 {g.min}개
                  </span>
                  {g.skills.map((s) => (
                    <SkillChip key={s.id} name={s.name} kind={g.kind} />
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )}
        {posting.extraRequirements.length > 0 && (
          <section className="flex flex-col gap-2" data-testid="extra-requirements">
            <h2 className={cardTitleClass}>
              기술 외 자격요건 <span className="font-normal text-neutral-500">{posting.extraRequirements.length}</span>
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
              {posting.extraRequirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        )}
        {posting.extraPreferences.length > 0 && (
          <section className="flex flex-col gap-2" data-testid="extra-preferences">
            <h2 className={cardTitleClass}>
              기술 외 우대 사항 <span className="font-normal text-neutral-500">{posting.extraPreferences.length}</span>
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
              {posting.extraPreferences.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        )}
        {posting.summary && (
          <section className="flex flex-col gap-2">
            <h2 className={cardTitleClass}>주요 업무</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{posting.summary}</p>
          </section>
        )}
      </div>

      {(posting.hiringSteps.length > 0 || posting.documents.length > 0) && (
        <div className={`grid gap-5 sm:grid-cols-2 ${cardClass}`}>
          <section className="flex flex-col gap-2" data-testid="hiring-steps">
            <h2 className={cardTitleClass}>전형 절차</h2>
            {posting.hiringSteps.length === 0 ? (
              <p className="text-sm text-neutral-500">미기재</p>
            ) : (
              <ol className="flex flex-wrap items-center gap-1.5 text-sm">
                {posting.hiringSteps.map((step, i) => (
                  <li key={`${i}-${step}`} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-neutral-400" aria-hidden>→</span>}
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5 dark:bg-neutral-800">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section className="flex flex-col gap-2" data-testid="documents">
            <h2 className={cardTitleClass}>제출 서류</h2>
            {posting.documents.length === 0 ? (
              <p className="text-sm text-neutral-500">미기재</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300">
                {posting.documents.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <NotesSection postingId={posting.id} memo={posting.memo} interviewOn={posting.interviewOn} />

      <div className={`flex flex-col gap-3 ${cardClass}`}>
        <InterviewSection postingId={posting.id} questions={questions} />
        <AiUsageNote />
      </div>

      <details className={`text-sm ${cardClass}`}>
        <summary className="cursor-pointer font-semibold">공고 원문</summary>
        <pre className="mt-3 max-h-[480px] overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-neutral-700 dark:text-neutral-300">
          {posting.rawText}
        </pre>
      </details>

      <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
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
      <h2 className={cardTitleClass}>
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
