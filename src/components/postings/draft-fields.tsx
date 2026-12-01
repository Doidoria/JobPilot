"use client";

import type { ReactNode } from "react";
import { inputClass } from "./styles";
import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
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
  requiredSkills: [],
  preferredSkills: [],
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
      <Field label="요약" error={errors.summary}>
        <textarea name="summary" rows={3} maxLength={1000} defaultValue={initial.summary ?? ""} className={inputClass} />
      </Field>
    </>
  );
}
