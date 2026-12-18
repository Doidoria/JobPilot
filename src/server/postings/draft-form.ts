import "server-only";
import { z } from "zod";
import { parseSkillGroups } from "@/lib/skills/groups";
import {
  EMPLOYMENT_TYPES,
  postingDraftSchema,
  splitSkills,
  type EmploymentType,
  type PostingDraft,
  splitLines,
  WORK_STYLES,
  type WorkStyle,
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

function optionalWorkStyle(value: string): WorkStyle | null {
  return (WORK_STYLES as readonly string[]).includes(value) ? (value as WorkStyle) : null;
}

function optionalEmploymentType(value: string): EmploymentType | null {
  return (EMPLOYMENT_TYPES as readonly string[]).includes(value) ? (value as EmploymentType) : null;
}

type DraftParseResult = ReturnType<typeof postingDraftSchema.safeParse>;

/** 등록·수정 폼이 함께 쓰는 입력 파싱 + 검증 (클라이언트 값은 항상 다시 검증한다) */
export function parseDraftForm(formData: FormData): DraftParseResult {
  // 묶음은 "필수 1: PHP, Node.js" 줄 형식 → 형식 오류는 skillGroups 필드 오류로 돌려준다
  const groups = parseSkillGroups(formText(formData, "skillGroups"));
  if (!groups.ok) {
    return {
      success: false,
      // 묶음 형식 오류도 다른 필드 오류와 같은 모양(ZodError)으로 돌려준다
      error: new z.ZodError([{ code: "custom", path: ["skillGroups"], message: groups.error, input: undefined }]) as z.ZodError<PostingDraft>,
    };
  }
  return postingDraftSchema.safeParse({
    company: formText(formData, "company"),
    title: formText(formData, "title"),
    employmentType: optionalEmploymentType(formText(formData, "employmentType")),
    careerMin: optionalInt(formText(formData, "careerMin")),
    careerMax: optionalInt(formText(formData, "careerMax")),
    deadline: formText(formData, "deadline") || null,
    summary: formText(formData, "summary") || null,
    location: formText(formData, "location") || null,
    workStyle: optionalWorkStyle(formText(formData, "workStyle")),
    employmentNote: formText(formData, "employmentNote") || null,
    careerNote: formText(formData, "careerNote") || null,
    hiringSteps: splitLines(formText(formData, "hiringSteps")),
    documents: splitLines(formText(formData, "documents")),
    extraPreferences: splitLines(formText(formData, "extraPreferences")),
    extraRequirements: splitLines(formText(formData, "extraRequirements")),
    requiredSkills: splitSkills(formText(formData, "requiredSkills")),
    preferredSkills: splitSkills(formText(formData, "preferredSkills")),
    skillGroups: groups.groups,
  });
}
