import { Suspense } from "react";
import { BackLink, PageHeader } from "@/components/shell/page-header";
import { requireUser } from "@/lib/session";
import { listMyEtcSkills } from "@/server/skills/categorize";
import { CategoryRow } from "./category-row";

export default function SkillCleanupPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <BackLink href="/skills">내 기술</BackLink>
      <PageHeader
        title="기타 기술 정리"
        description="공고나 내 기술 등록 때 자동으로 추가된 '기타' 분류 기술에 분류를 붙여요. 기술 사전은 모두가 함께 쓰므로, 나만 쓰는 기술만 정리할 수 있고 한 번 분류하면 다시 바꿀 수 없어요."
      />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <EtcList />
      </Suspense>
    </main>
  );
}

async function EtcList() {
  const user = await requireUser();
  const items = await listMyEtcSkills(user.id);
  if (items.length === 0) return <p className="text-sm text-neutral-500">정리할 기타 기술이 없어요. 🎉</p>;
  return (
    <>
      <p className="text-xs text-neutral-500">{items.length}개</p>
      <ul className="flex flex-col gap-2" data-testid="etc-list">
        {items.map((s) => (
          <CategoryRow key={s.skillId} skillId={s.skillId} name={s.name} />
        ))}
      </ul>
    </>
  );
}
