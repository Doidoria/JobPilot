"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import {
  analyzePostingAction,
  savePostingAction,
  type AnalyzeState,
  type SaveState,
} from "@/app/actions/postings";
import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  RAW_TEXT_MAX,
  type FieldErrors,
  type PostingDraft,
} from "@/lib/postings/schema";

const MANUAL_MESSAGES: Record<Extract<AnalyzeState, { status: "manual" }>["reason"], string> = {
  QUOTA: "AI 사용 한도에 도달했어요. 아래에 직접 입력해 주세요.",
  AUTH: "AI 설정(API 키)에 문제가 있어요. 아래에 직접 입력해 주세요.",
  UNAVAILABLE: "AI 분석에 실패했어요. 잠시 후 다시 시도하거나 아래에 직접 입력해 주세요.",
  INVALID_OUTPUT: "AI가 공고를 제대로 읽지 못했어요. 아래에 직접 입력해 주세요.",
};

const EMPTY_DRAFT: PostingDraft = {
  company: "",
  title: "",
  employmentType: null,
  careerMin: null,
  careerMax: null,
  deadline: null,
  summary: null,
  requiredSkills: [],
  preferredSkills: [],
};

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-200";
const buttonClass =
  "rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200";

export function PostingCreateForm() {
  const [analyzeState, analyzeAction, analyzing] = useActionState<AnalyzeState, FormData>(
    analyzePostingAction,
    { status: "idle" },
  );
  const [rawText, setRawText] = useState("");

  const confirmDraft =
    analyzeState.status === "draft"
      ? analyzeState.draft
      : analyzeState.status === "manual"
        ? EMPTY_DRAFT
        : null;

  return (
    <div className="flex flex-col gap-8">
      <form action={analyzeAction} className="flex flex-col gap-3">
        <label htmlFor="rawText" className="text-sm font-medium">
          채용공고 원문
        </label>
        <textarea
          id="rawText"
          name="rawText"
          rows={12}
          maxLength={RAW_TEXT_MAX}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="채용 사이트의 공고 내용을 그대로 붙여넣으세요. (회사명, 자격요건, 우대사항 포함)"
          className={`${inputClass} font-mono`}
          required
        />
        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span>
            {rawText.length.toLocaleString()} / {RAW_TEXT_MAX.toLocaleString()}자
          </span>
          <button type="submit" disabled={analyzing} className={buttonClass}>
            {analyzing ? "분석 중…" : "AI로 분석"}
          </button>
        </div>
        {analyzeState.status === "invalid" && <p className="text-sm text-red-600">{analyzeState.error}</p>}
        {analyzeState.status === "duplicate" && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            이미 등록한 공고예요. 같은 공고는 다시 분석하지 않아요.{" "}
            <Link href="/dashboard" className="underline">
              대시보드로 이동
            </Link>
          </p>
        )}
      </form>

      {confirmDraft && (analyzeState.status === "draft" || analyzeState.status === "manual") && (
        <ConfirmForm
          // 새 분석 결과가 오면 폼을 초기화
          key={`${analyzeState.status}-${analyzeState.rawText.length}-${confirmDraft.company}-${confirmDraft.title}`}
          rawText={analyzeState.rawText}
          initial={confirmDraft}
          notice={
            analyzeState.status === "manual"
              ? MANUAL_MESSAGES[analyzeState.reason]
              : "AI가 정리한 내용이에요. 틀린 부분을 고친 뒤 저장하세요."
          }
          tone={analyzeState.status === "manual" ? "warn" : "info"}
        />
      )}
    </div>
  );
}

function ConfirmForm({
  rawText,
  initial,
  notice,
  tone,
}: {
  rawText: string;
  initial: PostingDraft;
  notice: string;
  tone: "info" | "warn";
}) {
  const [saveState, saveAction, saving] = useActionState<SaveState, FormData>(savePostingAction, {
    status: "idle",
  });
  const errors: FieldErrors = saveState.status === "error" ? saveState.errors : {};

  if (saveState.status === "saved") {
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-sm dark:border-emerald-800 dark:bg-emerald-950">
        <p className="font-medium">공고를 저장했어요.</p>
        <div className="mt-3 flex gap-3">
          <Link href="/dashboard" className="underline">
            대시보드로 이동
          </Link>
          <button type="button" className="underline" onClick={() => window.location.reload()}>
            다른 공고 등록
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={saveAction} className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
      <p className={`text-sm ${tone === "warn" ? "text-amber-700 dark:text-amber-400" : "text-neutral-600 dark:text-neutral-400"}`}>
        {notice}
      </p>
      <input type="hidden" name="rawText" value={rawText} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="회사명" error={errors.company}>
          <input name="company" defaultValue={initial.company} className={inputClass} required maxLength={100} />
        </Field>
        <Field label="포지션" error={errors.title}>
          <input name="title" defaultValue={initial.title} className={inputClass} required maxLength={200} />
        </Field>
        <Field label="고용형태" error={errors.employmentType}>
          <select name="employmentType" defaultValue={initial.employmentType ?? ""} className={inputClass}>
            <option value="">미기재</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EMPLOYMENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="마감일 (비우면 상시)" error={errors.deadline}>
          <input type="date" name="deadline" defaultValue={initial.deadline ?? ""} className={inputClass} />
        </Field>
        <Field label="최소 경력(년, 신입 0)" error={errors.careerMin}>
          <input type="number" name="careerMin" min={0} max={30} defaultValue={initial.careerMin ?? ""} className={inputClass} />
        </Field>
        <Field label="최대 경력(년, 비우면 무관)" error={errors.careerMax}>
          <input type="number" name="careerMax" min={0} max={30} defaultValue={initial.careerMax ?? ""} className={inputClass} />
        </Field>
      </div>

      <Field label="필수 기술 (쉼표로 구분)" error={errors.requiredSkills}>
        <input name="requiredSkills" defaultValue={initial.requiredSkills.join(", ")} className={inputClass} />
      </Field>
      <Field label="우대 기술 (쉼표로 구분)" error={errors.preferredSkills}>
        <input name="preferredSkills" defaultValue={initial.preferredSkills.join(", ")} className={inputClass} />
      </Field>
      <Field label="요약" error={errors.summary}>
        <textarea name="summary" rows={3} maxLength={1000} defaultValue={initial.summary ?? ""} className={inputClass} />
      </Field>

      {saveState.status === "error" && <p className="text-sm text-red-600">{saveState.message}</p>}
      {saveState.status === "duplicate" && (
        <p className="text-sm text-amber-700 dark:text-amber-400">이미 등록한 공고예요.</p>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={buttonClass}>
          {saving ? "저장 중…" : "저장"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}
