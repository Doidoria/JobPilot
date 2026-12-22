import type { ExtractResult } from "./extract";
import type { OpenResponse, RuntimeMessage } from "./messages";

const MESSAGES = {
  image: "이미지로 된 공고예요.\n공고를 캡처해서 JobPilot의 “이미지 업로드”로 등록해 주세요.",
  none: "공고 본문을 찾지 못했어요.\n본문을 드래그한 뒤 다시 눌러주세요.",
  blocked: "이 페이지에서는 쓸 수 없어요.\n채용공고 페이지에서 눌러주세요.",
  failed: "JobPilot을 열지 못했어요. 다시 눌러주세요.",
} as const;

function show(message: string) {
  const el = document.getElementById("message");
  if (el) el.textContent = message;
}

async function extractFromTab(tabId: number): Promise<ExtractResult | null> {
  try {
    const [injection] = await chrome.scripting.executeScript({ target: { tabId }, files: ["extract.js"] });
    return (injection?.result as ExtractResult | undefined) ?? { status: "none" };
  } catch {
    // chrome:// 페이지, 웹스토어처럼 주입이 막힌 곳
    return null;
  }
}

async function run() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const result = tab?.id === undefined ? null : await extractFromTab(tab.id);
  if (!result) return show(MESSAGES.blocked);
  if (result.status !== "ok") return show(MESSAGES[result.status]);

  const message: RuntimeMessage = { type: "OPEN", text: result.text, truncated: result.truncated };
  const response: OpenResponse | undefined = await chrome.runtime.sendMessage(message);
  if (response?.ok) window.close();
  else show(MESSAGES.failed);
}

run().catch(() => show(MESSAGES.failed));
