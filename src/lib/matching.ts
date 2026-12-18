// 공고 ↔ 내 보유 기술 매칭률 — AI 없이 코드로 계산한다 (결정적·무료·테스트 가능).

export const REQUIRED_WEIGHT = 3;
export const PREFERRED_WEIGHT = 1;

/** 보유 레벨(1 초급 · 2 중급 · 3 고급)별 인정 비율 */
export const LEVEL_CREDIT: Readonly<Record<number, number>> = { 1: 0.5, 2: 0.75, 3: 1 };
export const LEVEL_LABELS: Readonly<Record<number, string>> = { 1: "초급", 2: "중급", 3: "고급" };

/**
 * 공고 기술 1개. groupNo가 있으면 같은 번호끼리 "이 중 groupMin개" 묶음이다(단독 기술은 둘 다 null).
 * 같은 묶음의 kind·groupMin은 저장 시 buildSkillRows가 같게 맞춘다.
 */
export type PostingSkillInput = {
  id: number;
  name: string;
  kind: "REQUIRED" | "PREFERRED";
  groupNo: number | null;
  groupMin: number | null;
};
export type MatchedSkill = PostingSkillInput & { level: number };

export type GroupStatus = {
  groupNo: number;
  kind: "REQUIRED" | "PREFERRED";
  min: number;
  skills: PostingSkillInput[];
  /** 보유한 멤버 수 */
  owned: number;
  satisfied: boolean;
};

export type MatchResult = {
  /** 0~100 정수. 공고에 기술 정보가 없으면 null */
  percent: number | null;
  /** 보유한 기술 (단독·묶음 모두) */
  matched: MatchedSkill[];
  /** 보유하지 않은 단독 기술 */
  missing: PostingSkillInput[];
  /** 묶음별 충족 상태 */
  groups: GroupStatus[];
};

function creditOf(level: number | undefined): number {
  return level === undefined ? 0 : (LEVEL_CREDIT[level] ?? 0);
}

export function weightOf(kind: "REQUIRED" | "PREFERRED"): number {
  return kind === "REQUIRED" ? REQUIRED_WEIGHT : PREFERRED_WEIGHT;
}

type Unit = { kind: "REQUIRED" | "PREFERRED"; min: number; skills: PostingSkillInput[]; groupNo: number | null };

/** 단독 기술은 "크기 1·min 1인 묶음"으로 보고 묶음 단위로 나눈다 */
export function toUnits(skills: readonly PostingSkillInput[]): Unit[] {
  const units: Unit[] = [];
  const byGroup = new Map<number, Unit>();
  for (const s of skills) {
    if (s.groupNo === null) {
      units.push({ kind: s.kind, min: 1, skills: [s], groupNo: null });
      continue;
    }
    let u = byGroup.get(s.groupNo);
    if (!u) {
      u = { kind: s.kind, min: s.groupMin ?? 1, skills: [], groupNo: s.groupNo };
      byGroup.set(s.groupNo, u);
      units.push(u);
    }
    u.skills.push(s);
  }
  for (const u of units) u.min = Math.min(Math.max(1, u.min), u.skills.length);
  return units;
}

/**
 * 매칭률 = Σ(묶음 점수) / Σ(묶음 가중치) × 100
 * - 묶음 가중치 = W × min (W: 필수 3, 우대 1). 단독 기술은 min 1인 묶음
 * - 묶음 점수 = W × (보유 멤버의 레벨 인정 비율 중 큰 것부터 min개의 합)
 * owned: skill_id → 레벨
 */
export function calcMatch(skills: readonly PostingSkillInput[], owned: ReadonlyMap<number, number>): MatchResult {
  const matched: MatchedSkill[] = [];
  const missing: PostingSkillInput[] = [];
  const groups: GroupStatus[] = [];
  let earned = 0;
  let total = 0;

  for (const u of toUnits(skills)) {
    const w = weightOf(u.kind);
    total += w * u.min;
    const credits = u.skills.map((s) => creditOf(owned.get(s.id))).sort((a, b) => b - a);
    earned += w * credits.slice(0, u.min).reduce((a, b) => a + b, 0);

    let ownedCount = 0;
    for (const s of u.skills) {
      const level = owned.get(s.id);
      if (level !== undefined && creditOf(level) > 0) {
        matched.push({ ...s, level });
        ownedCount += 1;
      } else if (u.groupNo === null) {
        missing.push(s);
      }
    }
    if (u.groupNo !== null) {
      groups.push({ groupNo: u.groupNo, kind: u.kind, min: u.min, skills: u.skills, owned: ownedCount, satisfied: ownedCount >= u.min });
    }
  }

  return { percent: total === 0 ? null : Math.round((earned / total) * 100), matched, missing, groups };
}

export type MissingDemand = { skillId: number; name: string; postings: number; required: number; score: number };

/**
 * 공고들에서 "내가 갖지 않아 부족한 기술"의 가중 빈도.
 * - 단독 기술: 가중치 W, 필수면 required +1
 * - 충족된 묶음의 멤버: 제외 (이미 요구를 채움)
 * - 미충족 묶음: 남은 필요 개수 × W를 보유하지 않은 멤버들에게 똑같이 나눠 준다 (required는 세지 않음)
 * 정렬: 점수 → 공고 수 → 이름
 */
export function rankMissing(
  postings: readonly (readonly PostingSkillInput[])[],
  owned: ReadonlyMap<number, number>,
  limit: number,
): MissingDemand[] {
  const acc = new Map<number, MissingDemand>();
  const add = (s: PostingSkillInput, score: number, required: boolean) => {
    const m = acc.get(s.id) ?? { skillId: s.id, name: s.name, postings: 0, required: 0, score: 0 };
    m.postings += 1;
    m.score += score;
    if (required) m.required += 1;
    acc.set(s.id, m);
  };
  for (const skills of postings) {
    for (const u of toUnits(skills)) {
      const unowned = u.skills.filter((s) => !owned.has(s.id));
      const remaining = u.min - (u.skills.length - unowned.length);
      if (unowned.length === 0 || remaining <= 0) continue;
      const share = (weightOf(u.kind) * remaining) / unowned.length;
      for (const s of unowned) add(s, share, u.groupNo === null && u.kind === "REQUIRED");
    }
  }
  return [...acc.values()]
    .map((m) => ({ ...m, score: Math.round(m.score * 10) / 10 }))
    .sort((a, b) => b.score - a.score || b.postings - a.postings || a.name.localeCompare(b.name))
    .slice(0, limit);
}
