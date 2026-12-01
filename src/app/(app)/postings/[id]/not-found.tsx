import Link from "next/link";
import { subButtonClass } from "@/components/postings/styles";

export default function PostingNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <h1 className="text-xl font-bold">공고를 찾을 수 없어요</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">삭제됐거나 주소가 올바르지 않아요.</p>
      <Link href="/postings" className={subButtonClass}>
        ← 내 공고 목록으로
      </Link>
    </main>
  );
}
