import "server-only";
import OpenAI from "openai";
import { env } from "@/lib/env";

const globalForOpenAI = globalThis as unknown as { openai?: OpenAI };

// SDK 자동 재시도는 끈다: 한도 초과(429)를 재시도하면 비용·지연만 늘어난다.
// 응답 형식 검증 실패에 대한 1회 재시도는 analyze 단계에서 직접 처리한다.
export const openai: OpenAI =
  globalForOpenAI.openai ??
  new OpenAI({ apiKey: env.OPENAI_API_KEY, maxRetries: 0, timeout: 45_000 });

if (env.NODE_ENV !== "production") globalForOpenAI.openai = openai;

export const OPENAI_MODEL: string = env.OPENAI_MODEL;
