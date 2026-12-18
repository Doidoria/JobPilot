// 기술 묶음("A 또는 B", "이 중 2개") — 폼 텍스트 ↔ 구조, 저장 전 정규화. 순수 함수만 둔다(테스트 대상).

export type SkillKind = "REQUIRED" | "PREFERRED";

/** 확인·수정 폼과 AI 결과가 쓰는 묶음 (기술명 기준) */
export type SkillGroupDraft = { kind: SkillKind; min: number; skills: string[] };

export const SKILL_GROUPS_MAX = 10;
export const GROUP_SKILLS_MAX = 20;

const KIND_LABEL: Record<SkillKind, string> = { REQUIRED: "필수", PREFERRED: "우대" };
const LINE_RE = /^(필수|우대)\s*(\d+)?\s*[:：]\s*(.+)$/;

export type ParseGroupsResult = { ok: true; groups: SkillGroupDraft[] } | { ok: false; error: string };

/**
 * 폼 입력 → 묶음 목록. 한 줄에 묶음 하나: "필수 1: PHP, Node.js" / "우대 2: AWS, Docker, Kubernetes".
 * 숫자를 빼면 1개("필수: A, B"). 빈 줄은 무시. 같은 묶음 안의 중복 기술명은 하나로.
 */
export function parseSkillGroups(text: string): ParseGroupsResult {
  const groups: SkillGroupDraft[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const [i, line] of lines.entries()) {
    const m = LINE_RE.exec(line);
    if (!m) return { ok: false, error: `${i + 1}번째 줄 형식이 맞지 않아요. 예: 필수 1: PHP, Node.js` };
    const seen = new Set<string>();
    const skills: string[] = [];
    for (const part of m[3].split(",")) {
      const v = part.trim();
      if (v && !seen.has(v.toLowerCase())) {
        seen.add(v.toLowerCase());
        skills.push(v);
      }
    }
    if (skills.length < 2) return { ok: false, error: `${i + 1}번째 줄: 묶음에는 기술이 2개 이상 있어야 해요.` };
    if (skills.length > GROUP_SKILLS_MAX) return { ok: false, error: `${i + 1}번째 줄: 묶음 하나에 기술은 ${GROUP_SKILLS_MAX}개까지예요.` };
    if (skills.some((s) => s.length > 50)) return { ok: false, error: `${i + 1}번째 줄: 기술명은 50자 이하로 입력해 주세요.` };
    const min = m[2] === undefined ? 1 : Number(m[2]);
    if (!Number.isInteger(min) || min < 1 || min >= skills.length) {
      return { ok: false, error: `${i + 1}번째 줄: 필요한 개수는 1 이상, 기술 수(${skills.length})보다 작아야 해요.` };
    }
    groups.push({ kind: m[1] === "필수" ? "REQUIRED" : "PREFERRED", min, skills });
  }
  if (groups.length > SKILL_GROUPS_MAX) return { ok: false, error: `묶음은 ${SKILL_GROUPS_MAX}개까지 입력할 수 있어요.` };
  return { ok: true, groups };
}

/** 묶음 목록 → 폼 텍스트 (parseSkillGroups의 역) */
export function formatSkillGroups(groups: readonly SkillGroupDraft[]): string {
  return groups.map((g) => `${KIND_LABEL[g.kind]} ${g.min}: ${g.skills.join(", ")}`).join("\n");
}

export type SkillRow = { skillId: number; kind: SkillKind; groupNo: number | null; groupMin: number | null };

/**
 * 기술명을 skill_id로 바꾼 뒤 저장할 행을 만든다. 한 공고에서 기술 하나는 한 곳에만 들어간다(PK).
 * 우선순위(먼저 나온 쪽이 차지): 단독 필수 → 묶음(입력 순서) → 단독 우대.
 * - 묶음에서 빠진 멤버만큼 크기가 줄면 min은 크기 이하로 줄인다
 * - 크기 1이 된 묶음은 그 묶음 종류의 단독 기술로, 0이면 버린다
 * - min이 크기와 같아진 묶음("둘 다 필요")은 단독 기술들로 푼다
 * - 묶음 번호는 1부터 다시 매긴다
 */
export function buildSkillRows(input: {
  required: readonly number[];
  groups: readonly { kind: SkillKind; min: number; ids: readonly number[] }[];
  preferred: readonly number[];
}): SkillRow[] {
  const taken = new Set<number>();
  const rows: SkillRow[] = [];
  const addSingle = (id: number, kind: SkillKind) => {
    if (taken.has(id)) return;
    taken.add(id);
    rows.push({ skillId: id, kind, groupNo: null, groupMin: null });
  };

  for (const id of input.required) addSingle(id, "REQUIRED");

  let groupNo = 0;
  for (const g of input.groups) {
    const members = [...new Set(g.ids)].filter((id) => !taken.has(id));
    const min = Math.min(Math.max(1, Math.trunc(g.min)), members.length);
    if (members.length === 0) continue;
    if (members.length === 1 || min === members.length) {
      for (const id of members) addSingle(id, g.kind);
      continue;
    }
    groupNo += 1;
    for (const id of members) {
      taken.add(id);
      rows.push({ skillId: id, kind: g.kind, groupNo, groupMin: min });
    }
  }

  for (const id of input.preferred) addSingle(id, "PREFERRED");
  return rows;
}

/** 저장된 기술(행) → 폼 초안: 단독 필수·우대 이름 목록 + 묶음. 수정 폼이 묶음을 잃지 않게 왕복시킨다 */
export function draftSkillsFromRows(
  rows: readonly { name: string; kind: SkillKind; groupNo: number | null; groupMin: number | null }[],
): { requiredSkills: string[]; preferredSkills: string[]; skillGroups: SkillGroupDraft[] } {
  const requiredSkills: string[] = [];
  const preferredSkills: string[] = [];
  const byGroup = new Map<number, SkillGroupDraft>();
  for (const r of rows) {
    if (r.groupNo === null) {
      (r.kind === "REQUIRED" ? requiredSkills : preferredSkills).push(r.name);
      continue;
    }
    const g = byGroup.get(r.groupNo) ?? { kind: r.kind, min: r.groupMin ?? 1, skills: [] };
    g.skills.push(r.name);
    byGroup.set(r.groupNo, g);
  }
  const skillGroups = [...byGroup.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g);
  return { requiredSkills, preferredSkills, skillGroups };
}
