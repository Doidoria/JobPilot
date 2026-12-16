import type { SkillCategory } from "@/db/schema";

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  LANGUAGE: "언어",
  FRONTEND: "프론트엔드",
  BACKEND: "백엔드",
  DATABASE: "데이터베이스",
  DEVOPS: "DevOps",
  CLOUD: "클라우드",
  MOBILE: "모바일",
  TESTING: "테스트",
  TOOL: "도구",
  ETC: "기타",
};

export function isSkillCategory(v: string): v is SkillCategory {
  return Object.hasOwn(SKILL_CATEGORY_LABELS, v);
}

/** 정리 화면에서 고를 수 있는 분류 (기타 제외) */
export const ASSIGNABLE_CATEGORIES = (Object.keys(SKILL_CATEGORY_LABELS) as SkillCategory[]).filter((c) => c !== "ETC");
