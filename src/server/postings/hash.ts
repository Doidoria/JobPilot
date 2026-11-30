import "server-only";
import { createHash } from "node:crypto";

/** 줄바꿈·공백 차이만 있는 같은 공고를 같은 값으로 만든다 */
export function normalizeRawText(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

export function hashRawText(raw: string): string {
  return createHash("sha256").update(normalizeRawText(raw)).digest("hex");
}
