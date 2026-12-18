import { Suspense } from "react";
import { BackLink, PageHeader } from "@/components/shell/page-header";
import { notFound } from "next/navigation";
import type { PostingDraft } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { draftSkillsFromRows } from "@/lib/skills/groups";
import { getPosting } from "@/server/postings/queries";
import { PostingEditForm } from "./posting-edit-form";

export default function PostingEditPage({ params }: PageProps<"/postings/[id]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <Suspense fallback={<BackLink href="/postings">내 공고</BackLink>}>
        {params.then(({ id }) => (
          <BackLink href={`/postings/${id}`}>공고로 돌아가기</BackLink>
        ))}
      </Suspense>
      <PageHeader title="공고 수정" />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        {params.then(({ id }) => (
          <EditContent id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function EditContent({ id }: { id: string }) {
  const user = await requireUser();
  const posting = await getPosting(user.id, id);
  // 다른 사용자의 공고도 "없음"으로 응답 (존재 여부 비노출)
  if (!posting) notFound();

  const initial: PostingDraft = {
    company: posting.company,
    title: posting.title,
    employmentType: posting.employmentType,
    careerMin: posting.careerMin,
    careerMax: posting.careerMax,
    deadline: posting.deadline,
    summary: posting.summary,
    location: posting.location,
    workStyle: posting.workStyle,
    employmentNote: posting.employmentNote,
    careerNote: posting.careerNote,
    hiringSteps: posting.hiringSteps,
    documents: posting.documents,
    extraPreferences: posting.extraPreferences,
    extraRequirements: posting.extraRequirements,
    // 묶음까지 폼에 채워야 저장할 때(기술 통째 교체) 묶음이 사라지지 않는다
    ...draftSkillsFromRows(posting.skills),
  };

  return (
    <>
      <PostingEditForm postingId={posting.id} initial={initial} />
      <p className="text-xs text-neutral-500">
        공고 원문과 지원 상태는 여기서 바뀌지 않아요. 기술을 바꾸면 기존 필수·우대·묶음이 통째로 교체돼요.
      </p>
    </>
  );
}
