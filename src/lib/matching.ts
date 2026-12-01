// 공고 ↔ 내 보유 기술 매칭률 — AI 없이 코드로 계산한다 (결정적·무료·테스트 가능).

export const REQUIRED_WEIGHT = 3;
export const PREFERRED_WEIGHT = 1;

/** 보유 레벨(1 초급 · 2 중급 · 3 고급)별 인정 비율 */
export const LEVEL_CREDIT: Readonly<Record<number, number>> = { 1: 0.5, 2: 0.75, 3: 1 };
export const LEVEL_LABELS: Readonly<Record<number, string>> = { 1: "초급", 2: "중급", 3: "고급" };

export type PostingSkillInput = { id: number; name: string; kind: "REQUIRED" | "PREFERRED" };
export type MatchedSkill = PostingSkillInput & { level: number };

export type MatchResult = {
  /** 0~100 정수. 공고에 기술 정보가 없으면 null */
  percent: number | null;
  matched: MatchedSkill[];
  missing: PostingSkillInput[];
};

function creditOf(level: number): number {
  return LEVEL_CREDIT[level] ?? 0;
}

/**
 * 매칭률 = Σ(가중치 × 레벨 인정 비율) / Σ(가중치) × 100
 * 가중치: 필수 3, 우대 1. 보유하지 않은 기술의 인정 비율은 0.
 * owned: skill_id → 레벨
 */
export function calcMatch(skills: readonly PostingSkillInput[], owned: ReadonlyMap<number, number>): MatchResult {
  const matched: MatchedSkill[] = [];
  const missing: PostingSkillInput[] = [];
  let earned = 0;
  let total = 0;

  for (const skill of skills) {
    const weight = skill.kind === "REQUIRED" ? REQUIRED_WEIGHT : PREFERRED_WEIGHT;
    total += weight;
    const level = owned.get(skill.id);
    if (level !== undefined && creditOf(level) > 0) {
      earned += weight * creditOf(level);
      matched.push({ ...skill, level });
    } else {
      missing.push(skill);
    }
  }

  return { percent: total === 0 ? null : Math.round((earned / total) * 100), matched, missing };
}
