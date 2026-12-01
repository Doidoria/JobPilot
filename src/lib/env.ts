import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL이 비어 있습니다.")
    .refine((v) => v.startsWith("postgres://") || v.startsWith("postgresql://"), {
      message: "DATABASE_URL은 postgres:// 또는 postgresql:// 로 시작해야 합니다.",
    }),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET은 32자 이상의 랜덤 문자열이어야 합니다."),
  AUTH_GOOGLE_ID: z.string().endsWith(".apps.googleusercontent.com", {
    message: "AUTH_GOOGLE_ID는 Google OAuth 클라이언트 ID여야 합니다.",
  }),
  AUTH_GOOGLE_SECRET: z.string().min(1, "AUTH_GOOGLE_SECRET이 비어 있습니다."),
  OPENAI_API_KEY: z.string().startsWith("sk-", "OPENAI_API_KEY는 sk- 로 시작해야 합니다."),
  OPENAI_MODEL: z.string().min(1).default("gpt-6-luna"),
  /** 사용자당 하루 AI 호출 한도 (공고 분석 + 면접 질문 생성 합산, KST 기준) */
  DAILY_AI_LIMIT: z.coerce.number().int().min(1).max(1000).default(30),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function loadEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `- ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`환경변수 설정 오류:\n${issues}`);
  }
  return parsed.data;
}

export const env: ServerEnv = loadEnv();
