import "server-only";
import type { APIError } from "openai";

export type AiFailureReason = "QUOTA" | "AUTH" | "UNAVAILABLE" | "INVALID_OUTPUT";

const QUOTA_CODES = new Set([
  "project_spend_limit_exceeded",
  "organization_spend_limit_exceeded",
  "credit_balance_exhausted",
  "insufficient_quota",
]);

/** OpenAI API 오류 → 사용자에게 안내할 분류 (한도 초과·인증·장애) */
export function classifyApiError(err: APIError): AiFailureReason {
  if (err.status === 401 || err.status === 403) return "AUTH";
  if (err.status === 429 && err.code && QUOTA_CODES.has(err.code)) return "QUOTA";
  return "UNAVAILABLE";
}
