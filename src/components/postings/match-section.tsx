import Link from "next/link";
import { LEVEL_LABELS, type MatchResult } from "@/lib/matching";

export function MatchSection({ match, hasOwnedSkills }: { match: MatchResult; hasOwnedSkills: boolean }) {
  if (match.percent === null) {
    return (
      <section className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-sm font-semibold">매칭률</h2>
        <p className="text-sm text-neutral-500">공고에 기술 정보가 없어 계산할 수 없어요. 수정 화면에서 기술을 추가해 보세요.</p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">매칭률</h2>
        <span className="text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400" data-testid="match-percent">
          {match.percent}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800" role="presentation">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${match.percent}%` }} />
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
              <span key={s.id} className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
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
                  s.kind === "REQUIRED"
                    ? "border-red-200 bg-red-50 font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                    : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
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
      {match.groups.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">&quot;이 중 N개&quot; 기술 묶음</h3>
          <ul className="flex flex-col gap-1.5" data-testid="skill-groups">
            {match.groups.map((g) => (
              <li
                key={g.groupNo}
                data-satisfied={g.satisfied}
                className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-xs ${
                  g.satisfied
                    ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30"
                    : g.kind === "REQUIRED"
                      ? "border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/30"
                      : "border-neutral-200 dark:border-neutral-700"
                }`}
              >
                <span className="font-medium">
                  {g.skills.map((s) => s.name).join(" / ")} 중 {g.min}개
                </span>
                <span className="text-neutral-500">
                  {g.kind === "REQUIRED" ? "필수" : "우대"} · 보유 {g.owned}개 · {g.satisfied ? "충족" : `${g.min - g.owned}개 더 필요`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-neutral-500">
        필수 3점·우대 1점 가중치, 레벨은 초급 50%·중급 75%·고급 100%로 계산해요. 묶음은 필요한 개수만큼만 점수에 들어가요(보유 기술 중 레벨이 높은 순).
      </p>
    </section>
  );
}
