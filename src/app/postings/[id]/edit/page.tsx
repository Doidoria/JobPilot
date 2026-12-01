import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PostingDraft } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { getPosting } from "@/server/postings/queries";
import { PostingEditForm } from "./posting-edit-form";

export default function PostingEditPage({ params }: PageProps<"/postings/[id]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <nav className="text-sm text-neutral-600 dark:text-neutral-400">
        <Suspense fallback={<span>← 공고</span>}>
          {params.then(({ id }) => (
            <Link href={`/postings/${id}`} className="underline">
              ← 공고로 돌아가기
            </Link>
          ))}
        </Suspense>
      </nav>
      <h1 className="text-2xl font-bold">공고 수정</h1>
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
    requiredSkills: posting.skills.filter((s) => s.kind === "REQUIRED").map((s) => s.name),
    preferredSkills: posting.skills.filter((s) => s.kind === "PREFERRED").map((s) => s.name),
  };

  return (
    <>
      <PostingEditForm postingId={posting.id} initial={initial} />
      <p className="text-xs text-neutral-500">
        공고 원문과 지원 상태는 여기서 바뀌지 않아요. 기술을 바꾸면 기존 필수·우대 목록이 통째로 교체돼요.
      </p>
    </>
  );
}
