// 기술 사전 시드: npm run db:seed
// 여러 번 실행해도 결과가 같다 (upsert). Next.js 밖에서 실행되므로 server-only 모듈(src/db/index.ts)은 쓰지 않는다.
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { skillAliases, skills } from "../src/db/schema";
import { SKILL_SEEDS } from "../src/db/seed/skills";
import { normalizeSkillKey } from "../src/lib/skills/normalize";

type AliasRow = { alias: string; skillName: string };

/** 정규화 키가 서로 다른 기술에 겹치면 시드 단계에서 바로 실패시킨다 */
function buildAliasRows(): AliasRow[] {
  const owner = new Map<string, string>();
  const names = new Set<string>();

  for (const seed of SKILL_SEEDS) {
    if (names.has(seed.name)) throw new Error(`중복 기술명: ${seed.name}`);
    names.add(seed.name);

    for (const raw of [seed.name, ...(seed.aliases ?? [])]) {
      const key = normalizeSkillKey(raw);
      if (!key) throw new Error(`빈 별칭: "${raw}" (${seed.name})`);
      const prev = owner.get(key);
      if (prev && prev !== seed.name) {
        throw new Error(`별칭 충돌: "${raw}" → "${key}" 가 ${prev} / ${seed.name} 양쪽에 있음`);
      }
      owner.set(key, seed.name);
    }
  }
  return [...owner].map(([alias, skillName]) => ({ alias, skillName }));
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL이 없습니다. .env.example을 .env.local로 복사하세요.");

  const aliasRows = buildAliasRows();
  const client = postgres(url, { max: 1, prepare: false });
  const db = drizzle(client);

  try {
    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(skills)
        .values(SKILL_SEEDS.map(({ name, category }) => ({ name, category })))
        .onConflictDoUpdate({ target: skills.name, set: { category: sql`excluded.category` } })
        .returning({ id: skills.id, name: skills.name });

      const idByName = new Map(inserted.map((s) => [s.name, s.id]));

      await tx
        .insert(skillAliases)
        .values(
          aliasRows.map(({ alias, skillName }) => {
            const skillId = idByName.get(skillName);
            if (skillId === undefined) throw new Error(`skill id 없음: ${skillName}`);
            return { alias, skillId };
          }),
        )
        .onConflictDoUpdate({ target: skillAliases.alias, set: { skillId: sql`excluded.skill_id` } });
    });

    console.log(`OK: skills ${SKILL_SEEDS.length}개, aliases ${aliasRows.length}개 반영`);
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error("시드 실패:", err instanceof Error ? err.message : err);
  process.exit(1);
});
