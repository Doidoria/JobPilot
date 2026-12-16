import { Suspense } from "react";
import Link from "next/link";
import { cardClass, subButtonClass } from "@/components/postings/styles";
import { PageHeader } from "@/components/shell/page-header";
import { requireUser } from "@/lib/session";
import { listSkillNames, listUserSkills, USER_SKILLS_MAX } from "@/server/skills/user-skills";
import { AddSkillForm, SkillRow } from "./skill-forms";

export default function SkillsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <PageHeader
        title="내 기술"
        description="가진 기술과 숙련도를 등록하면 공고마다 매칭률과 부족한 기술을 계산해요. 별칭도 인식해요(리액트 → React)."
        actions={
          <>
            <Link href="/skills/cleanup" className={subButtonClass}>
              &apos;기타&apos; 기술 정리
            </Link>
            <Link href="/skills/priority" className={subButtonClass}>
              학습 우선순위
            </Link>
          </>
        }
      />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <SkillsContent />
      </Suspense>
    </main>
  );
}

async function SkillsContent() {
  const user = await requireUser();
  const [mine, names] = await Promise.all([listUserSkills(user.id), listSkillNames()]);

  return (
    <>
      <div className={cardClass}>
        <AddSkillForm skillNames={names} />
      </div>
      {mine.length === 0 ? (
        <p className="text-sm text-neutral-500">아직 등록한 기술이 없어요. 위에서 추가해 보세요.</p>
      ) : (
        <>
          <p className="text-xs text-neutral-500">
            {mine.length} / {USER_SKILLS_MAX}개
          </p>
          <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {mine.map((s) => (
              <SkillRow key={s.skillId} skillId={s.skillId} name={s.name} category={s.category} level={s.level} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
