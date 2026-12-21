// 상위 기술 인정: A를 쓰려면 사실상 B를 함께 쓰는 관계. 공고는 "Spring", 내 기술은 "Spring Boot"처럼
// 표기가 달라 매칭에서 빠지는 문제를 막는다. 매칭률·학습 우선순위 계산에만 쓰고 내 기술 목록은 바꾸지 않는다.
export const IMPLIED_SKILLS: Readonly<Record<string, readonly string[]>> = {
  "Spring Boot": ["Spring"],
  "Spring Security": ["Spring"],
  "Next.js": ["React"],
  Nuxt: ["Vue.js"],
  NestJS: ["Node.js"],
  Express: ["Node.js"],
  TypeScript: ["JavaScript"],
  // 관계형 DB를 써 봤으면 SQL을 쓴 것 (공고의 단독 "SQL" = 쿼리 작성 능력). 반대 방향(SQL → MySQL)은 인정하지 않는다
  MySQL: ["SQL"],
  MariaDB: ["SQL"],
  PostgreSQL: ["SQL"],
  Oracle: ["SQL"],
  MSSQL: ["SQL"],
};

/**
 * 보유 기술(이름·레벨)로부터 추가로 인정할 기술 이름과 레벨을 구한다.
 * 같은 기술을 여러 경로로 인정받으면 가장 높은 레벨, 이미 직접 보유한 기술은 제외한다.
 */
export function impliedLevels(owned: readonly { name: string; level: number }[]): Map<string, number> {
  const direct = new Set(owned.map((o) => o.name));
  const result = new Map<string, number>();
  for (const { name, level } of owned) {
    for (const implied of IMPLIED_SKILLS[name] ?? []) {
      if (direct.has(implied)) continue;
      result.set(implied, Math.max(result.get(implied) ?? 0, level));
    }
  }
  return result;
}
