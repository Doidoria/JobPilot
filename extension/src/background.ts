import { postingMessage, type PostingMessage } from "../../src/lib/extension/protocol";
import { parseRuntimeMessage, type OpenResponse, type RuntimeMessage, type TakeResponse } from "./messages";

// 본문은 storage.session(메모리, 브라우저를 닫으면 삭제)에 "연 탭"별로 잠깐만 둔다.
// 탭별로 두면 공고 여러 개를 연달아 보내도 섞이지 않고, 같은 탭에서 로그인하고 와도 남아 있다.

const TTL_MS = 30 * 60 * 1000;
const PREFIX = "posting:";
type Pending = { message: PostingMessage; expiresAt: number };

const keyOf = (tabId: number) => `${PREFIX}${tabId}`;

/** 탭을 연 직후 저장이 끝나기 전에 등록 화면이 요청해도 기다렸다 준다 */
let opening: Promise<unknown> = Promise.resolve();

async function openPosting(text: string, truncated: boolean): Promise<OpenResponse> {
  await removeExpired();
  const tab = await chrome.tabs.create({ url: `${APP_ORIGIN}/postings/new` });
  if (tab.id === undefined) return { ok: false };
  const pending: Pending = { message: postingMessage(crypto.randomUUID(), text, truncated), expiresAt: Date.now() + TTL_MS };
  await chrome.storage.session.set({ [keyOf(tab.id)]: pending });
  return { ok: true };
}

async function readPending(tabId: number): Promise<Pending | undefined> {
  const stored = await chrome.storage.session.get(keyOf(tabId));
  return stored[keyOf(tabId)] as Pending | undefined;
}

async function takePosting(tabId: number): Promise<TakeResponse> {
  await opening;
  const pending = await readPending(tabId);
  if (!pending) return null;
  if (pending.expiresAt > Date.now()) return pending.message;
  await chrome.storage.session.remove(keyOf(tabId));
  return null;
}

async function finishPosting(tabId: number, id: string): Promise<void> {
  if ((await readPending(tabId))?.message.id === id) await chrome.storage.session.remove(keyOf(tabId));
}

async function removeExpired(): Promise<void> {
  const all = await chrome.storage.session.get(null);
  const expired = Object.entries(all).filter(([key, value]) => key.startsWith(PREFIX) && (value as Pending).expiresAt <= Date.now());
  if (expired.length > 0) await chrome.storage.session.remove(expired.map(([key]) => key));
}

function handle(message: RuntimeMessage, sender: chrome.runtime.MessageSender): Promise<OpenResponse | TakeResponse | void> | null {
  // 본문 보내기는 확장 팝업만, 받기는 JobPilot 탭의 최상위 문서만 할 수 있다
  if (message.type === "OPEN") {
    if (sender.url !== chrome.runtime.getURL("popup.html")) return null;
    const result = openPosting(message.text, message.truncated);
    opening = result.catch(() => undefined);
    return result;
  }
  const tabId = sender.tab?.id;
  if (tabId === undefined || sender.frameId !== 0 || sender.origin !== APP_ORIGIN) return null;
  return message.type === "TAKE" ? takePosting(tabId) : finishPosting(tabId, message.id);
}

chrome.runtime.onMessage.addListener((data: unknown, sender, sendResponse) => {
  const message = sender.id === chrome.runtime.id ? parseRuntimeMessage(data) : null;
  const result = message && handle(message, sender);
  if (!result) {
    sendResponse(null);
    return false;
  }
  result.then((value) => sendResponse(value ?? null)).catch(() => sendResponse(null));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void chrome.storage.session.remove(keyOf(tabId));
});
