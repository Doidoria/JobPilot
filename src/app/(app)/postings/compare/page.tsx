import { Suspense } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/postings/badges";
import { buttonClass } from "@/components/postings/styles";
import { BackLink, PageHeader } from "@/components/shell/page-header";
import { buildCompareRows, COMPARE_MAX, COMPARE_MIN, parseCompareIds, type CompareCell } from "@/lib/compare";
import { LEVEL_LABELS, calcMatch } from "@/lib/matching";
import { careerLabel } from "@/lib/postings/format";
import { EMPLOYMENT_TYPE_LABELS, WORK_STYLE_LABELS } from "@/lib/postings/schema";
import { requireUser } from "@/lib/session";
import { getPosting, listPostings, type PostingDetail } from "@/server/postings/queries";
import { getOwnedLevels } from "@/server/skills/user-skills";

export default function ComparePage({ searchParams }: PageProps<"/postings/compare">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <BackLink href="/postings">내 공고</BackLink>
      <PageHeader title="공고 비교" description={`공고 ${COMPARE_MIN}~${COMPARE_MAX}개를 골라 조건과 기술을 나란히 봐요.`} />
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        {searchParams.then((sp) => (
          <CompareContent rawIds={sp.ids} />
        ))}
      </Suspense>
    </main>
  );
}

async function CompareContent({ rawIds }: { rawIds: string | string[] | undefined }) {
  const user = await requireUser();
  const ids = parseCompareIds(rawIds);
  const [{ items: all }, owned] = await Promise.all([listPostings(user.id), getOwnedLevels(user.id)]);

  // 내 공고만 조회된다(소유 확인은 getPosting의 user_id 조건). 남의 id·잘못된 id는 조용히 제외.
  const picked = (await Promise.all(ids.map((id) => getPosting(user.id, id)))).filter((p): p is PostingDetail => p !== null);
  const selected = new Set(picked.map((p) => p.id));

  return (
    <>
      <form method="get" className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <p className="text-sm font-medium">
          비교할 공고 선택 <span className="font-normal text-neutral-500">(최대 {COMPARE_MAX}개)</span>
        </p>
        {all.length === 0 ? (
          <p className="text-sm text-neutral-500">
            등록한 공고가 없어요.{" "}
            <Link href="/postings/new" className="underline">
              공고 등록
            </Link>
          </p>
        ) : (
          <ul className="grid max-h-80 gap-1 overflow-y-auto rounded-lg border border-neutral-200 p-1 sm:grid-cols-2 dark:border-neutral-800" data-testid="compare-picker">
            {all.map((p) => (
              <li key={p.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800">
                  <input type="checkbox" name="ids" value={p.id} defaultChecked={selected.has(p.id)} className="size-4 accent-indigo-600" />
                  <span className="min-w-0 truncate">
                    <span className="text-neutral-500">{p.company}</span> · {p.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {all.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={buttonClass}>
              비교하기
            </button>
            <p className="text-xs text-neutral-500">
              {all.length > 8 ? "목록을 스크롤해 더 볼 수 있어요. " : ""}
              {COMPARE_MAX}개를 넘게 고르면 앞의 {COMPARE_MAX}개만 비교해요.
            </p>
          </div>
        )}
      </form>

      {ids.length > 0 && picked.length < COMPARE_MIN ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400" data-testid="compare-need-more">
          비교하려면 내 공고를 {COMPARE_MIN}개 이상 골라 주세요.
        </p>
      ) : picked.length >= COMPARE_MIN ? (
        <CompareTable postings={picked} owned={owned} />
      ) : null}
    </>
  );
}

const CELL_STYLES: Record<Exclude<CompareCell, null>, string> = {
  REQUIRED: "border border-indigo-200 bg-indigo-50 font-medium text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200",
  PREFERRED: "border border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400",
};

function CompareTable({ postings, owned }: { postings: PostingDetail[]; owned: ReadonlyMap<number, number> }) {
  const rows = buildCompareRows(postings.map((p) => p.skills));
  const matches = postings.map((p) => calcMatch(p.skills, owned));
  const th = "bg-neutral-50 px-3 py-2 text-left text-xs font-medium text-neutral-500 dark:bg-neutral-800/50";

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900" data-testid="compare-table">
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <thead>
          <tr>
            <th className={th} />
            {postings.map((p) => (
              <th key={p.id} className="px-3 py-3 text-left align-top font-normal">
                <p className="text-xs text-neutral-500">{p.company}</p>
                <Link href={`/postings/${p.id}`} className="font-medium hover:underline">
                  {p.title}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
          <Row label="지원 상태">
            {postings.map((p) => (
              <td key={p.id} className="px-3 py-2">
                <StatusBadge status={p.status} />
              </td>
            ))}
          </Row>
          <Row label="마감일">{postings.map((p) => <Td key={p.id}>{p.deadline ?? "상시"}</Td>)}</Row>
          <Row label="고용형태">{postings.map((p) => <Td key={p.id}>{p.employmentType ? EMPLOYMENT_TYPE_LABELS[p.employmentType] : "미기재"}</Td>)}</Row>
          <Row label="근무지">{postings.map((p) => <Td key={p.id}>{p.location ?? "미기재"}</Td>)}</Row>
          <Row label="근무 형태">{postings.map((p) => <Td key={p.id}>{p.workStyle ? WORK_STYLE_LABELS[p.workStyle] : "미기재"}</Td>)}</Row>
          <Row label="경력">{postings.map((p) => <Td key={p.id}>{careerLabel(p.careerMin, p.careerMax)}</Td>)}</Row>
          <Row label="내 매칭률">
            {matches.map((m, i) => (
              <Td key={postings[i].id} strong>
                <span data-testid="compare-match">{m.percent === null ? "—" : `${m.percent}%`}</span>
              </Td>
            ))}
          </Row>
          {rows.map((r) => (
            <tr key={r.skillId} data-testid="compare-skill-row">
              <th scope="row" className="min-w-32 px-3 py-2 text-left font-medium">
                {r.name}
                {owned.has(r.skillId) && (
                  <span className="ml-1.5 inline-block whitespace-nowrap rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-normal text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    보유 {LEVEL_LABELS[owned.get(r.skillId) ?? 0] ?? ""}
                  </span>
                )}
              </th>
              {r.cells.map((c, i) => (
                <td key={postings[i].id} className="px-3 py-2">
                  {c ? (
                    <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs ${CELL_STYLES[c]}`}>
                      {c === "REQUIRED" ? "필수" : "우대"}
                      {r.groupMins[i] !== null && `(택${r.groupMins[i]})`}
                    </span>
                  ) : (
                    <span className="text-neutral-300 dark:text-neutral-700">—</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={postings.length + 1} className="px-3 py-4 text-neutral-500">
                선택한 공고에 기술 정보가 없어요.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr>
      <th scope="row" className="px-3 py-2 text-left text-xs font-medium text-neutral-500">
        {label}
      </th>
      {children}
    </tr>
  );
}

function Td({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return <td className={`px-3 py-2 ${strong ? "font-semibold" : ""}`}>{children}</td>;
}
