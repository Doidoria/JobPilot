import { isValidRawText, type PostingMessage } from "../../src/lib/extension/protocol";

// 확장 내부 메시지 (popup·content script → service worker)
export type RuntimeMessage =
  | { type: "OPEN"; text: string; truncated: boolean }
  | { type: "TAKE" }
  | { type: "DONE"; id: string };

export type OpenResponse = { ok: boolean };
export type TakeResponse = PostingMessage | null;

export function parseRuntimeMessage(data: unknown): RuntimeMessage | null {
  if (typeof data !== "object" || data === null || !("type" in data)) return null;
  if (data.type === "TAKE") return { type: "TAKE" };
  if (data.type === "DONE" && "id" in data && typeof data.id === "string") return { type: "DONE", id: data.id };
  if (data.type === "OPEN" && "text" in data && "truncated" in data && isValidRawText(data.text) && typeof data.truncated === "boolean") {
    return { type: "OPEN", text: data.text, truncated: data.truncated };
  }
  return null;
}
