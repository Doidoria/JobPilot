// 학습 우선순위 — "이 기술을 중급으로 배우면 평균 매칭률이 몇 %p 오르는가"를 코드로 계산한다 (AI 없음, 결정적).
import { calcMatch, type PostingSkillInput } from "./matching";

/** 가정하는 학습 후 레벨 (2 = 중급) */
export const ASSUMED_LEVEL = 2;

export type LearningItem = {
  skillId: number;
  name: string;
  /** 이 기술이 요구되는 공고 수 / 그중 필수 */
  postings: number;
  required: number;
  /** 평균 매칭률 상승폭(%p, 소수 1자리) */
  gain: number;
};

export type LearningResult = { baseAvg: number | null; items: LearningItem[] };

/** 공고별 매칭률(calcMatch, 반올림 정수)의 평균 — 대시보드 평균 매칭률과 같은 방식. 기술 정보 없는 공고는 제외 */
export function avgMatchPercent(postings: readonly (readonly PostingSkillInput[])[], owned: ReadonlyMap<number, number>): number | null {
  const percents: number[] = [];
  for (const skills of postings) {
    const p = calcMatch(skills, owned).percent;
    if (p !== null) percents.push(p);
  }
  return percents.length === 0 ? null : percents.reduce((a, b) => a + b, 0) / percents.length;
}

/**
 * 내가 갖지 않은 기술마다 "추가했을 때" 평균 매칭률 상승폭을 구해 큰 순으로 정렬한다.
 * 동점이면 공고 수 많은 순 → 이름순. 상승폭 0인 기술은 제외.
 */
export function rankLearning(
  postings: readonly (readonly PostingSkillInput[])[],
  owned: ReadonlyMap<number, number>,
  limit = 10,
  level = ASSUMED_LEVEL,
): LearningResult {
  const baseAvg = avgMatchPercent(postings, owned);
  if (baseAvg === null) return { baseAvg: null, items: [] };

  const stats = new Map<number, { name: string; postings: number; required: number }>();
  for (const skills of postings) {
    for (const s of skills) {
      if (owned.has(s.id)) continue;
      const st = stats.get(s.id) ?? { name: s.name, postings: 0, required: 0 };
      st.postings += 1;
      if (s.kind === "REQUIRED" && s.groupNo === null) st.required += 1;
      stats.set(s.id, st);
    }
  }

  const items: LearningItem[] = [];
  for (const [skillId, st] of stats) {
    const withSkill = new Map(owned).set(skillId, level);
    const after = avgMatchPercent(postings, withSkill) ?? baseAvg;
    const gain = Math.round((after - baseAvg) * 10) / 10;
    if (gain > 0) items.push({ skillId, ...st, gain });
  }
  items.sort((a, b) => b.gain - a.gain || b.postings - a.postings || a.name.localeCompare(b.name));
  return { baseAvg: Math.round(baseAvg), items: items.slice(0, limit) };
}
