import { z } from "zod";
import { RAW_TEXT_MAX, RAW_TEXT_MIN } from "@/lib/postings/raw-text-limits";
import { GROUP_SKILLS_MAX, SKILL_GROUPS_MAX } from "@/lib/skills/groups";

// 공고 입력 규칙 — 클라이언트 폼·Server Action·AI 결과 검증이 모두 이 스키마를 쓴다.

export { RAW_TEXT_MAX, RAW_TEXT_MIN };
export const SKILLS_MAX = 40;
/** 한 공고에서 AI가 나눠 주는 포지션 최대 수 (신입/경력 등) */
export const POSITIONS_MAX = 4;

export const EMPLOYMENT_TYPES = ["FULL_TIME", "CONTRACT", "INTERN", "FREELANCE", "OTHER"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "정규직",
  CONTRACT: "계약직",
  INTERN: "인턴",
  FREELANCE: "프리랜서",
  OTHER: "기타",
};

export const WORK_STYLES = ["ONSITE", "HYBRID", "REMOTE"] as const;
export type WorkStyle = (typeof WORK_STYLES)[number];
export const WORK_STYLE_LABELS: Record<WorkStyle, string> = {
  ONSITE: "출근",
  HYBRID: "하이브리드(일부 재택)",
  REMOTE: "전면 재택",
};

/** 목록형 필드(전형 절차·제출 서류·기술 외 우대) 한도 */
export const LIST_ITEMS_MAX = 15;
export const LIST_ITEM_LEN_MAX = 200;

/** 폼의 "한 줄에 하나" 입력 → 목록. 브라우저 textarea는 CRLF로 보내므로 \r?\n으로 나눈다. 빈 줄·앞뒤 공백·중복 제거 */
export function splitLines(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of input.split(/\r?\n/)) {
    const v = line.trim().replace(/^[-•·*]\s*/, "");
    if (v && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

const listField = z
  .array(z.string().trim().min(1).max(LIST_ITEM_LEN_MAX, `항목은 ${LIST_ITEM_LEN_MAX}자 이하로 입력해 주세요.`))
  .max(LIST_ITEMS_MAX, `항목은 ${LIST_ITEMS_MAX}개까지 입력할 수 있어요.`);
const optionalNote = (max: number) => z.string().trim().max(max, `${max}자 이하로 입력해 주세요.`).nullable();

export const rawTextSchema = z
  .string()
  .trim()
  .min(RAW_TEXT_MIN, `공고 내용을 ${RAW_TEXT_MIN}자 이상 붙여넣어 주세요.`)
  .max(RAW_TEXT_MAX, `공고는 ${RAW_TEXT_MAX.toLocaleString()}자까지 입력할 수 있어요.`);

const careerYears = z.int("경력은 정수(년)로 입력해 주세요.").min(0).max(30).nullable();

const skillName = z.string().trim().min(1).max(50, "기술명은 50자 이하로 입력해 주세요.");

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const postingDraftSchema = z
  .object({
    company: z.string().trim().min(1, "회사명을 입력해 주세요.").max(100),
    title: z.string().trim().min(1, "공고 제목(포지션)을 입력해 주세요.").max(200),
    employmentType: z.enum(EMPLOYMENT_TYPES).nullable(),
    careerMin: careerYears,
    careerMax: careerYears,
    deadline: z
      .string()
      .refine(isValidDate, "마감일은 YYYY-MM-DD 형식의 실제 날짜여야 해요.")
      .nullable(),
    summary: z.string().trim().max(1000).nullable(),
    location: optionalNote(50),
    workStyle: z.enum(WORK_STYLES).nullable(),
    employmentNote: optionalNote(200),
    careerNote: optionalNote(200),
    hiringSteps: listField,
    documents: listField,
    extraPreferences: listField,
    extraRequirements: listField,
    requiredSkills: z.array(skillName).max(SKILLS_MAX),
    preferredSkills: z.array(skillName).max(SKILLS_MAX),
    /** "이 중 min개" 기술 묶음. 멤버 2개 이상, min은 1 이상·멤버 수 미만 */
    skillGroups: z
      .array(
        z
          .object({
            kind: z.enum(["REQUIRED", "PREFERRED"]),
            min: z.int().min(1),
            skills: z.array(skillName).min(2).max(GROUP_SKILLS_MAX),
          })
          .refine((g) => g.min < g.skills.length, { message: "묶음의 필요 개수는 기술 수보다 작아야 해요." }),
      )
      .max(SKILL_GROUPS_MAX),
  })
  .refine((d) => d.careerMin === null || d.careerMax === null || d.careerMax >= d.careerMin, {
    message: "최대 경력은 최소 경력보다 작을 수 없어요.",
    path: ["careerMax"],
  });

export type PostingDraft = z.infer<typeof postingDraftSchema>;

export type DraftField = keyof PostingDraft;
export type FieldErrors = Partial<Record<DraftField | "rawText", string>>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in out)) {
      out[key as DraftField] = issue.message;
    }
  }
  return out;
}

/** "React, Spring Boot\nDocker" → ["React", "Spring Boot", "Docker"] (빈 값·중복 제거) */
export function splitSkills(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of input.split(/[,\n]/)) {
    const v = part.trim();
    if (v && !seen.has(v.toLowerCase())) {
      seen.add(v.toLowerCase());
      out.push(v);
    }
  }
  return out;
}

// ─────────────────────────────────────────────
// 이미지 입력 (Vercel 함수 요청 본문 4.5MB 제한 → 브라우저에서 줄이고 압축해서 보낸다)
// ─────────────────────────────────────────────
export const IMAGE_MAX_COUNT = 8;
export const IMAGE_TOTAL_MAX_BYTES = 4 * 1024 * 1024;
/** 브라우저 전처리: 가로를 이 값 이하로 줄인다 (공고 글자가 읽히는 수준) */
export const IMAGE_MAX_WIDTH = 1200;
/** 세로로 아주 긴 이미지는 이 높이 단위로 잘라 보낸다 (모델의 이미지당 패치 한도 대비) */
export const IMAGE_SLICE_HEIGHT = 8000;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";
