import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

// 이미지로 분석한 공고는 저장 단계에서 이미지를 다시 받지 않는다.
// 분석 때 계산한 이미지 해시를 확인 폼에 실어 보내되, 사용자 id에 묶어 서명해서 위조를 막는다.

function sign(userId: string, hash: string): string {
  return createHmac("sha256", env.AUTH_SECRET).update(`posting-source:${userId}:${hash}`).digest("base64url");
}

export function createSourceToken(userId: string, hash: string): string {
  return `${hash}.${sign(userId, hash)}`;
}

/** 유효하면 해시, 아니면 null */
export function verifySourceToken(userId: string, token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const hash = token.slice(0, dot);
  if (!/^img:[0-9a-f]{64}$/.test(hash)) return null;
  const expected = Buffer.from(sign(userId, hash));
  const given = Buffer.from(token.slice(dot + 1));
  return expected.length === given.length && timingSafeEqual(expected, given) ? hash : null;
}
