import Link from "next/link";
import { LEVEL_LABELS, type MatchResult } from "@/lib/matching";

export function MatchSection({ match, hasOwnedSkills }: { match: MatchResult; hasOwnedSkills: boolean }) {
  if (match.percent === null) {
    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">매칭률</h2>
        <p className="text-sm text-neutral-500">공고에 기술 정보가 없어 계산할 수 없어요. 수정 화면에서 기술을 추가해 보세요.</p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">매칭률</h2>
        <span className="text-2xl font-bold" data-testid="match-percent">
          {match.percent}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800" role="presentation">
        <div className="h-full bg-emerald-500" style={{ width: `${match.percent}%` }} />
      </div>
      {!hasOwnedSkills && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          아직 보유 기술을 등록하지 않았어요.{" "}
          <Link href="/skills" className="underline">
            내 기술 등록하기
          </Link>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">맞는 기술 {match.matched.length}</h3>
          <div className="flex flex-wrap gap-1.5" data-testid="matched-skills">
            {match.matched.map((s) => (
              <span key={s.id} className="rounded-md border border-emerald-300 px-2 py-0.5 text-xs dark:border-emerald-800">
                {s.name} · {LEVEL_LABELS[s.level]}
              </span>
            ))}
            {match.matched.length === 0 && <span className="text-xs text-neutral-500">없음</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-red-700 dark:text-red-400">부족한 기술 {match.missing.length}</h3>
          <div className="flex flex-wrap gap-1.5" data-testid="missing-skills">
            {match.missing.map((s) => (
              <span
                key={s.id}
                className={`rounded-md border px-2 py-0.5 text-xs ${
                  s.kind === "REQUIRED" ? "border-red-400 font-medium dark:border-red-700" : "border-neutral-300 dark:border-neutral-700"
                }`}
              >
                {s.name}
                {s.kind === "REQUIRED" ? " · 필수" : " · 우대"}
              </span>
            ))}
            {match.missing.length === 0 && <span className="text-xs text-neutral-500">없음</span>}
          </div>
        </div>
      </div>
      <p className="text-xs text-neutral-500">필수 3점·우대 1점 가중치, 레벨은 초급 50%·중급 75%·고급 100%로 계산해요.</p>
    </section>
  );
}
