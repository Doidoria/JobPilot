import "server-only";
import {
  EMPLOYMENT_TYPES,
  postingDraftSchema,
  splitSkills,
  type EmploymentType,
} from "@/lib/postings/schema";

/** FormData 문자열 값 (없거나 파일이면 빈 문자열) */
export function formText(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function optionalInt(value: string): number | null {
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : Number.NaN; // NaN → zod에서 "정수" 오류
}

function optionalEmploymentType(value: string): EmploymentType | null {
  return (EMPLOYMENT_TYPES as readonly string[]).includes(value) ? (value as EmploymentType) : null;
}

/** 등록·수정 폼이 함께 쓰는 입력 파싱 + 검증 (클라이언트 값은 항상 다시 검증한다) */
export function parseDraftForm(formData: FormData) {
  return postingDraftSchema.safeParse({
    company: formText(formData, "company"),
    title: formText(formData, "title"),
    employmentType: optionalEmploymentType(formText(formData, "employmentType")),
    careerMin: optionalInt(formText(formData, "careerMin")),
    careerMax: optionalInt(formText(formData, "careerMax")),
    deadline: formText(formData, "deadline") || null,
    summary: formText(formData, "summary") || null,
    requiredSkills: splitSkills(formText(formData, "requiredSkills")),
    preferredSkills: splitSkills(formText(formData, "preferredSkills")),
  });
}
