import "server-only";
import { and, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { postingSkills, postings, skillAliases, skills, users } from "@/db/schema";
import { buildSkillRows } from "@/lib/skills/groups";
import { POSTINGS_MAX_PER_USER } from "@/lib/limits";
import type { PostingDraft } from "@/lib/postings/schema";
import { normalizeSkillKey } from "@/lib/skills/normalize";
import { hashRawText } from "./hash";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** 저장된 공고 수 (AI 호출 전에 개수 한도를 미리 확인하는 용도. 실제 보장은 createPosting의 잠금 확인) */
export async function countPostings(userId: string): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(postings).where(eq(postings.userId, userId));
  return n;
}

export function postingLimitMessage(): string {
  return `저장할 수 있는 공고는 최대 ${POSTINGS_MAX_PER_USER}개예요. 안 쓰는 공고를 삭제한 뒤 다시 시도해 주세요.`;
}

/** 같은 사용자·같은 출처 해시(텍스트 정규화 해시 또는 이미지 해시)의 기존 공고 id */
export async function findPostingIdByHash(userId: string, rawHash: string): Promise<string | null> {
  const [row] = await db
    .select({ id: postings.id })
    .from(postings)
    .where(and(eq(postings.userId, userId), eq(postings.rawHash, rawHash)))
    .limit(1);
  return row?.id ?? null;
}

export async function findPostingIdByRawText(userId: string, rawText: string): Promise<string | null> {
  return findPostingIdByHash(userId, hashRawText(rawText));
}

/**
 * 기술명 → skill_id.
 * 별칭 사전에 없는 기술은 사전에 새로 추가한다(category ETC). 같은 키가 동시에 추가돼도 충돌 없이 처리.
 */
export async function resolveSkillIds(tx: Tx, names: string[]): Promise<Map<string, number>> {
  const displayByKey = new Map<string, string>();
  for (const name of names) {
    const key = normalizeSkillKey(name);
    if (key && !displayByKey.has(key)) displayByKey.set(key, name.trim());
  }
  const keys = [...displayByKey.keys()];
  if (keys.length === 0) return new Map();

  const lookup = async (ks: string[]) =>
    tx
      .select({ alias: skillAliases.alias, skillId: skillAliases.skillId })
      .from(skillAliases)
      .where(inArray(skillAliases.alias, ks));

  const idByKey = new Map((await lookup(keys)).map((r) => [r.alias, r.skillId]));
  const missing = keys.filter((k) => !idByKey.has(k));

  if (missing.length > 0) {
    await tx
      .insert(skills)
      .values(missing.map((k) => ({ name: displayByKey.get(k) ?? k, category: "ETC" as const })))
      .onConflictDoNothing({ target: skills.name });

    const created = await tx
      .select({ id: skills.id, name: skills.name })
      .from(skills)
      .where(inArray(skills.name, missing.map((k) => displayByKey.get(k) ?? k)));
    const idByName = new Map(created.map((s) => [s.name, s.id]));

    const aliasRows = missing.flatMap((k) => {
      const id = idByName.get(displayByKey.get(k) ?? k);
      return id === undefined ? [] : [{ alias: k, skillId: id }];
    });
    if (aliasRows.length > 0) {
      await tx.insert(skillAliases).values(aliasRows).onConflictDoNothing({ target: skillAliases.alias });
    }
    for (const r of await lookup(missing)) idByKey.set(r.alias, r.skillId);
  }

  const out = new Map<string, number>();
  for (const name of names) {
    const id = idByKey.get(normalizeSkillKey(name));
    if (id !== undefined) out.set(name, id);
  }
  return out;
}

/**
 * 공고의 기술(단독 필수·우대 + 묶음)을 저장한다 (기술명 정규화 → skill_id). 호출자가 트랜잭션을 연다.
 * 별칭으로 같은 기술이 된 항목·여러 곳에 나온 기술은 buildSkillRows 규칙으로 한 곳에만 넣는다(PK: posting_id + skill_id).
 */
export async function insertPostingSkills(
  tx: Tx,
  postingId: string,
  draft: Pick<PostingDraft, "requiredSkills" | "preferredSkills" | "skillGroups">,
): Promise<void> {
  const idByName = await resolveSkillIds(tx, [
    ...draft.requiredSkills,
    ...draft.preferredSkills,
    ...draft.skillGroups.flatMap((g) => g.skills),
  ]);
  const ids = (names: readonly string[]) => names.flatMap((n) => idByName.get(n) ?? []);

  const rows = buildSkillRows({
    required: ids(draft.requiredSkills),
    groups: draft.skillGroups.map((g) => ({ kind: g.kind, min: g.min, ids: ids(g.skills) })),
    preferred: ids(draft.preferredSkills),
  });
  if (rows.length > 0) {
    await tx.insert(postingSkills).values(rows.map((r) => ({ postingId, ...r })));
  }
}

/**
 * 초안 → postings 컬럼 (등록·수정이 같이 쓴다). 새 컬럼은 nullable/기본값이 있어 빠뜨려도 타입 오류가 안 나므로
 * 매핑을 한 곳에 모아 등록·수정이 어긋나지 않게 한다.
 */
export function postingDetailColumns(draft: PostingDraft) {
  return {
    company: draft.company,
    title: draft.title,
    employmentType: draft.employmentType,
    careerMin: draft.careerMin,
    careerMax: draft.careerMax,
    deadline: draft.deadline,
    summary: draft.summary,
    location: draft.location,
    workStyle: draft.workStyle,
    employmentNote: draft.employmentNote,
    careerNote: draft.careerNote,
    hiringSteps: draft.hiringSteps,
    documents: draft.documents,
    extraPreferences: draft.extraPreferences,
    extraRequirements: draft.extraRequirements,
  } satisfies Record<Exclude<keyof PostingDraft, "requiredSkills" | "preferredSkills" | "skillGroups">, unknown>;
}

export type CreatePostingResult =
  | { ok: true; postingId: string }
  | { ok: false; reason: "DUPLICATE"; postingId: string | null }
  | { ok: false; reason: "LIMIT" };

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const code = (err as { code?: unknown }).code;
  const causeCode = (err as { cause?: { code?: unknown } }).cause?.code;
  return code === UNIQUE_VIOLATION || causeCode === UNIQUE_VIOLATION;
}

/**
 * 공고 + 공고별 기술을 하나의 트랜잭션으로 저장. userId는 반드시 세션에서 받은 값.
 * rawHash를 주지 않으면 원문 텍스트로 계산한다 (이미지 입력은 서명 검증된 이미지 해시를 넘긴다).
 */
export async function createPosting(
  userId: string,
  rawText: string,
  draft: PostingDraft,
  rawHash: string = hashRawText(rawText),
): Promise<CreatePostingResult> {
  try {
    const postingId = await db.transaction(async (tx) => {
      // 사용자 행을 잠가 같은 사용자의 동시 저장이 개수 한도를 넘지 않게 한다
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
      const [{ n }] = await tx.select({ n: count() }).from(postings).where(eq(postings.userId, userId));
      if (n >= POSTINGS_MAX_PER_USER) return null;

      const [posting] = await tx
        .insert(postings)
        .values({
          userId,
          ...postingDetailColumns(draft),
          rawText,
          rawHash,
        })
        .returning({ id: postings.id });

      await insertPostingSkills(tx, posting.id, draft);
      return posting.id;
    });

    if (postingId === null) return { ok: false, reason: "LIMIT" };
    return { ok: true, postingId };
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { ok: false, reason: "DUPLICATE", postingId: await findPostingIdByHash(userId, rawHash) };
    }
    throw err;
  }
}
