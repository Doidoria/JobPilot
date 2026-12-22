import { isPageMessage, isReadyMessage, parsePostingMessage, parseReceivedId } from "../../src/lib/extension/protocol";
import type { RuntimeMessage } from "./messages";

// JobPilot 페이지에서만 실행된다. 등록 폼이 "준비됨"을 보내면 이 탭에 맡겨 둔 본문을 전달한다.

async function send(message: RuntimeMessage): Promise<unknown> {
  try {
    return await chrome.runtime.sendMessage(message);
  } catch {
    // 확장을 새로고침한 뒤 남아 있는 예전 content script. 페이지를 새로고침하면 해결된다
    return null;
  }
}

window.addEventListener("message", async (event: MessageEvent<unknown>) => {
  if (!isPageMessage(event, window)) return;

  if (isReadyMessage(event.data)) {
    const posting = parsePostingMessage(await send({ type: "TAKE" }));
    if (posting) window.postMessage(posting, window.location.origin);
    return;
  }
  const receivedId = parseReceivedId(event.data);
  if (receivedId) await send({ type: "DONE", id: receivedId });
});
