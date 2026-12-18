import type { AdapterAccountType } from "next-auth/adapters";
import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const timestamptz = (name: string) => timestamp(name, { mode: "date", withTimezone: true });

// ─────────────────────────────────────────────
// Auth.js (DB 세션 방식) — @auth/drizzle-adapter 기본 스키마와 호환
// JS 키는 어댑터가 요구하는 이름 그대로, DB 컬럼은 snake_case
// ─────────────────────────────────────────────

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamptz("email_verified"),
  image: text("image"),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamptz("expires").notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamptz("expires").notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// ─────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────

export const skillCategory = pgEnum("skill_category", [
  "LANGUAGE",
  "FRONTEND",
  "BACKEND",
  "DATABASE",
  "DEVOPS",
  "CLOUD",
  "MOBILE",
  "TESTING",
  "TOOL",
  "ETC",
]);

export const postingStatus = pgEnum("posting_status", [
  "INTERESTED",
  "APPLIED",
  "DOCUMENT_PASSED",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
]);

export const employmentType = pgEnum("employment_type", [
  "FULL_TIME",
  "CONTRACT",
  "INTERN",
  "FREELANCE",
  "OTHER",
]);

export const postingSkillKind = pgEnum("posting_skill_kind", ["REQUIRED", "PREFERRED"]);

// ─────────────────────────────────────────────
// 기술 사전
// ─────────────────────────────────────────────

/** 정규화된 기술 사전 (표시용 이름) */
export const skills = pgTable("skills", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  category: skillCategory("category").notNull().default("ETC"),
});

/** 별칭 → 기술. alias는 normalizeSkillKey()로 정규화된 키 ("reactjs" → React) */
export const skillAliases = pgTable(
  "skill_aliases",
  {
    alias: text("alias").primaryKey(),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [index("skill_aliases_skill_id_idx").on(t.skillId)],
);

/** 내 보유 기술 (레벨 1~3) */
export const userSkills = pgTable(
  "user_skills",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    level: smallint("level").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.skillId] }),
    check("user_skills_level_check", sql`${t.level} between 1 and 3`),
  ],
);

// ─────────────────────────────────────────────
// 채용공고
// ─────────────────────────────────────────────

export const WORK_STYLES = ["ONSITE", "HYBRID", "REMOTE"] as const;
export type WorkStyle = (typeof WORK_STYLES)[number];
export const workStyle = pgEnum("work_style", WORK_STYLES);

export const postings = pgTable(
  "postings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    company: text("company").notNull(),
    title: text("title").notNull(),
    employmentType: employmentType("employment_type"),
    /** 최소 경력(년). 0 = 신입, null = 미기재 */
    careerMin: smallint("career_min"),
    /** 최대 경력(년). null = 무관/미기재 */
    careerMax: smallint("career_max"),
    summary: text("summary"),
    /** null = 상시채용/미기재 */
    deadline: date("deadline", { mode: "string" }),
    status: postingStatus("status").notNull().default("INTERESTED"),
    /** 근무지 "시·도 시·군·구" (예: 서울 강서구). 필터용으로 짧게 */
    location: text("location"),
    /** 근무 형태: 출근 / 하이브리드(일부 재택) / 전면 재택. null = 미기재 */
    workStyle: workStyle("work_style"),
    /** 고용 조건 메모 (예: 정규직 또는 계약직, 계약 1년, 수습 3개월) */
    employmentNote: text("employment_note"),
    /** 경력 인정 범위 메모 (예: 인턴·개인 프로젝트·부트캠프 포함) */
    careerNote: text("career_note"),
    /** 전형 절차 (순서대로) */
    hiringSteps: text("hiring_steps").array().notNull().default(sql`'{}'::text[]`),
    /** 제출 서류 */
    documents: text("documents").array().notNull().default(sql`'{}'::text[]`),
    /** 기술 외 우대 사항 (전공·자격증·도메인 경험 등) */
    extraPreferences: text("extra_preferences").array().notNull().default(sql`'{}'::text[]`),
    /** 자격요건 중 기술이 아닌 항목(예: "AI 코딩 도구를 활용한 개발이 가능한 분") — 매칭률에는 넣지 않는다 */
    extraRequirements: text("extra_requirements").array().notNull().default(sql`'{}'::text[]`),
    /** 지원 메모 (사용자 입력, 최대 2000자) */
    memo: text("memo"),
    /** 면접 일정 날짜(KST 기준 날짜). null = 미정 */
    interviewOn: date("interview_on", { mode: "string" }),
    rawText: text("raw_text").notNull(),
    /** 정규화한 원문의 SHA-256 — 같은 공고 중복 등록·재분석 방지 */
    rawHash: text("raw_hash").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique("postings_user_raw_hash_uq").on(t.userId, t.rawHash),
    index("postings_user_status_idx").on(t.userId, t.status),
    index("postings_user_deadline_idx").on(t.userId, t.deadline),
    check("postings_memo_len_check", sql`${t.memo} is null or char_length(${t.memo}) <= 2000`),
    check("postings_location_len_check", sql`${t.location} is null or char_length(${t.location}) <= 50`),
    check("postings_employment_note_len_check", sql`${t.employmentNote} is null or char_length(${t.employmentNote}) <= 200`),
    check("postings_career_note_len_check", sql`${t.careerNote} is null or char_length(${t.careerNote}) <= 200`),
    check("postings_career_min_check", sql`${t.careerMin} is null or ${t.careerMin} >= 0`),
    check(
      "postings_career_range_check",
      sql`${t.careerMin} is null or ${t.careerMax} is null or ${t.careerMax} >= ${t.careerMin}`,
    ),
  ],
);

/** 공고 ↔ 기술 다대다. 한 공고에서 같은 기술은 필수/우대 중 하나로만 */
export const postingSkills = pgTable(
  "posting_skills",
  {
    postingId: uuid("posting_id")
      .notNull()
      .references(() => postings.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    kind: postingSkillKind("kind").notNull(),
    // 기술 묶음("이 중 group_min개"). 같은 group_no끼리 한 묶음, 단독 기술은 둘 다 null.
    // 묶음 안의 kind·group_min 일치와 min ≤ 크기는 저장 시 buildSkillRows가 보장한다(행 단위 CHECK로는 못 막음).
    groupNo: smallint("group_no"),
    groupMin: smallint("group_min"),
  },
  (t) => [
    primaryKey({ columns: [t.postingId, t.skillId] }),
    check("posting_skills_group_pair", sql`(${t.groupNo} is null) = (${t.groupMin} is null)`),
    check("posting_skills_group_values", sql`${t.groupNo} is null or (${t.groupNo} >= 1 and ${t.groupMin} >= 1)`),
    // 대시보드 "기술 요구 빈도" 집계용 (PK는 posting_id가 선두라 skill_id 단독 조회에 못 씀)
    index("posting_skills_skill_id_idx").on(t.skillId),
  ],
);

export const interviewQuestions = pgTable(
  "interview_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postingId: uuid("posting_id")
      .notNull()
      .references(() => postings.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [index("interview_questions_posting_id_idx").on(t.postingId)],
);

/** 요청 속도 제한: 사용자·버킷당 1행 (고정 윈도우). 만료된 윈도우는 다음 요청이 덮어써서 별도 정리가 필요 없다. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bucket: text("bucket").notNull(),
    windowStart: timestamptz("window_start").notNull().defaultNow(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.bucket] }), check("rate_limits_count_check", sql`${t.count} >= 0`)],
);

/** 사용자별 일일 AI 사용량 (date는 KST 기준 날짜를 앱에서 계산해 저장) */
export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.date] }),
    check("ai_usage_count_check", sql`${t.count} >= 0`),
  ],
);

export type Skill = typeof skills.$inferSelect;
export type Posting = typeof postings.$inferSelect;
export type NewPosting = typeof postings.$inferInsert;
export type PostingStatus = (typeof postingStatus.enumValues)[number];
export type PostingSkillKind = (typeof postingSkillKind.enumValues)[number];
export type SkillCategory = (typeof skillCategory.enumValues)[number];
