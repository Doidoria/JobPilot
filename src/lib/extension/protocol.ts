import { RAW_TEXT_MAX, RAW_TEXT_MIN } from "../postings/raw-text-limits";

// 등록 화면(페이지) ↔ 크롬 확장 content script가 window.postMessage로 주고받는 메시지.
// 순서: 페이지 READY → 확장 POSTING → 페이지 RECEIVED(확장이 임시 본문 삭제)
// 확장 빌드(extension/)도 이 파일을 쓰므로 "@/" 별칭 대신 상대 경로로 import한다.

const READY = "jobpilot:ready";
const POSTING = "jobpilot:posting";
const RECEIVED = "jobpilot:received";

export type PostingMessage = { type: typeof POSTING; id: string; text: string; truncated: boolean };

const ID_PATTERN = /^[0-9a-f-]{36}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}

/** 같은 창이 같은 출처로 보낸 메시지인지 (iframe·다른 창·다른 출처 차단) */
export function isPageMessage(
  event: Pick<MessageEvent<unknown>, "origin" | "source">,
  page: { location: { origin: string } },
): boolean {
  return event.source === page && event.origin === page.location.origin;
}

export const readyMessage = () => ({ type: READY });
export const receivedMessage = (id: string) => ({ type: RECEIVED, id });
export const postingMessage = (id: string, text: string, truncated: boolean): PostingMessage => ({
  type: POSTING,
  id,
  text,
  truncated,
});

export function isReadyMessage(data: unknown): boolean {
  return isRecord(data) && data.type === READY;
}

export function parseReceivedId(data: unknown): string | null {
  return isRecord(data) && data.type === RECEIVED && isId(data.id) ? data.id : null;
}

export function isValidRawText(value: unknown): value is string {
  return typeof value === "string" && value.length <= RAW_TEXT_MAX && value.trim().length >= RAW_TEXT_MIN;
}

/** 형식이나 길이가 맞지 않으면 null. 필요한 필드만 새 객체로 돌려준다 */
export function parsePostingMessage(data: unknown): PostingMessage | null {
  if (!isRecord(data) || data.type !== POSTING) return null;
  const { id, text, truncated } = data;
  if (!isId(id) || !isValidRawText(text) || typeof truncated !== "boolean") return null;
  return postingMessage(id, text, truncated);
}
