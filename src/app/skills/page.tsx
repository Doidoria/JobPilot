import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { listSkillNames, listUserSkills, USER_SKILLS_MAX } from "@/server/skills/user-skills";
import { AddSkillForm, SkillRow } from "./skill-forms";

export default function SkillsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">내 기술</h1>
        <Link href="/postings" className="text-sm text-neutral-600 underline dark:text-neutral-400">
          내 공고
        </Link>
      </header>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        가진 기술과 숙련도를 등록하면 공고마다 매칭률과 부족한 기술을 계산해요. 별칭도 인식해요(리액트 → React).
      </p>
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
      <AddSkillForm skillNames={names} />
      {mine.length === 0 ? (
        <p className="text-sm text-neutral-500">아직 등록한 기술이 없어요. 위에서 추가해 보세요.</p>
      ) : (
        <>
          <p className="text-xs text-neutral-500">
            {mine.length} / {USER_SKILLS_MAX}개
          </p>
          <ul className="flex flex-col gap-2">
            {mine.map((s) => (
              <SkillRow key={s.skillId} skillId={s.skillId} name={s.name} category={s.category} level={s.level} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
