import { describe, expect, it } from "vitest";
import { RAW_TEXT_MAX, RAW_TEXT_MIN } from "../postings/raw-text-limits";
import {
  isPageMessage,
  isReadyMessage,
  parsePostingMessage,
  parseReceivedId,
  postingMessage,
  readyMessage,
  receivedMessage,
} from "./protocol";

const ID = "3f0c1b8e-6a53-4c0e-9d55-0d1f6a2b7c11";
const TEXT = "가".repeat(RAW_TEXT_MIN);

describe("isPageMessage", () => {
  const page = { location: { origin: "https://app.example" } };
  const from = (source: unknown, origin: string) => isPageMessage({ source: source as MessageEventSource, origin }, page);

  it("같은 창·같은 출처만 통과", () => {
    expect(from(page, "https://app.example")).toBe(true);
    expect(from(page, "https://evil.example")).toBe(false);
    expect(from({}, "https://app.example")).toBe(false);
    expect(from(null, "https://app.example")).toBe(false);
  });
});

describe("parsePostingMessage", () => {
  it("올바른 메시지는 통과하고 모르는 필드는 버린다", () => {
    expect(parsePostingMessage({ ...postingMessage(ID, TEXT, false), html: "<b>" })).toEqual(postingMessage(ID, TEXT, false));
  });

  it("길이 경계", () => {
    expect(parsePostingMessage(postingMessage(ID, "a".repeat(RAW_TEXT_MAX), true))).not.toBeNull();
    expect(parsePostingMessage(postingMessage(ID, "a".repeat(RAW_TEXT_MAX + 1), true))).toBeNull();
    expect(parsePostingMessage(postingMessage(ID, "a".repeat(RAW_TEXT_MIN - 1), false))).toBeNull();
    expect(parsePostingMessage(postingMessage(ID, " ".repeat(200), false))).toBeNull();
  });

  it.each([
    null,
    "jobpilot:posting",
    {},
    { type: "other", id: ID, text: TEXT, truncated: false },
    { type: "jobpilot:posting", id: "1", text: TEXT, truncated: false },
    { type: "jobpilot:posting", id: ID, text: [TEXT], truncated: false },
    { type: "jobpilot:posting", id: ID, text: TEXT },
  ])("형식이 다르면 거부 %#", (data) => expect(parsePostingMessage(data)).toBeNull());
});

describe("READY / RECEIVED", () => {
  it("자기 형식만 인식한다", () => {
    expect(isReadyMessage(readyMessage())).toBe(true);
    expect(isReadyMessage(receivedMessage(ID))).toBe(false);
    expect(parseReceivedId(receivedMessage(ID))).toBe(ID);
    expect(parseReceivedId({ type: "jobpilot:received", id: 1 })).toBeNull();
    expect(parseReceivedId(readyMessage())).toBeNull();
  });
});
