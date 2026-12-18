"use client";

import type { ReactNode } from "react";
import { inputClass } from "./styles";
import { formatSkillGroups } from "@/lib/skills/groups";
import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  WORK_STYLE_LABELS,
  WORK_STYLES,
  type FieldErrors,
  type PostingDraft,
} from "@/lib/postings/schema";

export const EMPTY_DRAFT: PostingDraft = {
  company: "",
  title: "",
  employmentType: null,
  careerMin: null,
  careerMax: null,
  deadline: null,
  summary: null,
  location: null,
  workStyle: null,
  employmentNote: null,
  careerNote: null,
  hiringSteps: [],
  documents: [],
  extraPreferences: [],
  extraRequirements: [],
  requiredSkills: [],
  preferredSkills: [],
  skillGroups: [],
};

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

/** 공고 등록(확인 폼)과 수정이 함께 쓰는 입력 칸. 서버 검증은 postingDraftSchema 하나로 한다. */
export function DraftFields({ initial, errors }: { initial: PostingDraft; errors: FieldErrors }) {
  return (
    <>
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
      <Field label="기술 묶음 — &quot;이 중 N개&quot; (한 줄에 하나, 없으면 비워 두기)" error={errors.skillGroups}>
        <textarea
          name="skillGroups"
          rows={Math.max(2, initial.skillGroups.length + 1)}
          defaultValue={formatSkillGroups(initial.skillGroups)}
          placeholder={"필수 1: PHP, Node.js\n우대 2: AWS, Docker, Kubernetes"}
          className={inputClass}
        />
        <span className="text-xs text-neutral-500">
          공고에 &quot;A 또는 B&quot;, &quot;이 중 2~3개&quot;처럼 적힌 기술이에요. 묶음 안에서 필요한 개수만 갖추면 충족으로 계산해요.
        </span>
      </Field>
      <fieldset className="flex flex-col gap-4 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <legend className="pr-2 text-sm font-semibold">근무 조건 · 전형</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="근무지 (시·도 구, 예: 서울 강서구)" error={errors.location}>
            <input name="location" defaultValue={initial.location ?? ""} maxLength={50} className={inputClass} />
          </Field>
          <Field label="근무 형태" error={errors.workStyle}>
            <select name="workStyle" defaultValue={initial.workStyle ?? ""} className={inputClass}>
              <option value="">미기재</option>
              {WORK_STYLES.map((w) => (
                <option key={w} value={w}>
                  {WORK_STYLE_LABELS[w]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="고용 조건 메모 (예: 계약 1년, 수습 3개월)" error={errors.employmentNote}>
            <input name="employmentNote" defaultValue={initial.employmentNote ?? ""} maxLength={200} className={inputClass} />
          </Field>
          <Field label="경력 인정 범위 (예: 인턴·개인 프로젝트 포함)" error={errors.careerNote}>
            <input name="careerNote" defaultValue={initial.careerNote ?? ""} maxLength={200} className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="전형 절차 (한 줄에 하나, 순서대로)" error={errors.hiringSteps}>
            <textarea name="hiringSteps" rows={4} defaultValue={initial.hiringSteps.join("\n")} className={inputClass} />
          </Field>
          <Field label="제출 서류 (한 줄에 하나)" error={errors.documents}>
            <textarea name="documents" rows={4} defaultValue={initial.documents.join("\n")} className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="기술 외 자격요건 (한 줄에 하나 — 기술 이름 없는 필수 조건)" error={errors.extraRequirements}>
            <textarea name="extraRequirements" rows={4} defaultValue={initial.extraRequirements.join("\n")} className={inputClass} />
          </Field>
          <Field label="기술 외 우대 사항 (한 줄에 하나 — 전공·자격증·도메인 경험 등)" error={errors.extraPreferences}>
            <textarea name="extraPreferences" rows={4} defaultValue={initial.extraPreferences.join("\n")} className={inputClass} />
          </Field>
        </div>
      </fieldset>

      <Field label="요약" error={errors.summary}>
        <textarea name="summary" rows={3} maxLength={1000} defaultValue={initial.summary ?? ""} className={inputClass} />
      </Field>
    </>
  );
}
