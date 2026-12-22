import { RAW_TEXT_MAX } from "../../src/lib/postings/raw-text-limits";

/** 공고 내용이 아닌 버튼 글자. 한 줄이 통째로 같을 때만 지운다 */
const UI_LINES = new Set(["관심기업", "입사지원", "지도보기", "상세보기", "팔로우", "스크랩", "공유하기", "더보기", "기업정보 더보기", "상세 정보 더 보기", "상세 정보 접기", "신고하기"]);

/** 볼 때마다 바뀌는 값. 남겨 두면 같은 공고도 원문 해시가 달라져 중복 검사를 통과한다 */
const VOLATILE_LINE = /^(D-(\d+|day)|조회수 ?[\d,]+|채용중 ?\d+)$/i;
const REMAINING_LABEL = /^남은 ?기간$/;
const REMAINING_VALUE = /^(\d+일)? ?\d{1,2}:\d{2}(:\d{2})?$|^\d+일$/;

/** 줄 끝 공백·보이지 않는 문자·연속 빈 줄 정리. 드래그한 글에도 쓰므로 내용은 지우지 않는다 */
export function normalizeText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/[\u00a0\u3000\t]/g, " ")
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 자동 추출한 글에서 버튼 글자와 볼 때마다 바뀌는 값까지 지운다 */
export function cleanExtracted(input: string): string {
  const lines = normalizeText(input).split("\n");
  const kept = lines.filter((line, i) => {
    if (UI_LINES.has(line) || VOLATILE_LINE.test(line) || REMAINING_LABEL.test(line)) return false;
    return !(REMAINING_VALUE.test(line) && REMAINING_LABEL.test(lines[i - 1] ?? ""));
  });
  return normalizeText(kept.join("\n"));
}

/** 처음으로 패턴에 맞는 줄부터 뒤를 버린다 (기업 정보·추천 공고 등) */
export function cutFrom(input: string, pattern: RegExp): string {
  const lines = input.split("\n");
  const at = lines.findIndex((line) => pattern.test(line.trim()));
  return at < 0 ? input : lines.slice(0, at).join("\n");
}

/** 등록 화면의 글자 수 한도에 맞춘다. 가능하면 줄 단위로 자른다 */
export function fitToLimit(text: string, max = RAW_TEXT_MAX): { text: string; truncated: boolean } {
  if (text.length <= max) return { text, truncated: false };
  const cut = text.slice(0, max);
  const lastBreak = cut.lastIndexOf("\n");
  const kept = lastBreak > max * 0.9 ? cut.slice(0, lastBreak) : cut.replace(/[\ud800-\udbff]$/, "");
  return { text: kept.trimEnd(), truncated: true };
}
