import { RAW_TEXT_MIN } from "../../src/lib/postings/raw-text-limits";
import { cleanExtracted, cutFrom, fitToLimit, normalizeText } from "./clean-text";

// 사용자가 버튼을 누른 탭에 한 번만 주입된다. 지금 보고 있는 공고 1개만 읽고, 다른 페이지는 열지 않는다.

export type ExtractResult =
  | { status: "ok"; source: "selection" | "page"; text: string; truncated: boolean }
  | { status: "image" }
  | { status: "none" };

const FRAME_WAIT_MS = 3000;
/** 상세 본문 글자가 이보다 적고 큰 이미지가 있으면 이미지 공고로 본다 */
const IMAGE_POSTING_TEXT_MAX = 200;

type Part = { text: string; imageOnly: boolean };

export async function extractPosting(): Promise<ExtractResult> {
  const selected = normalizeText(selectionText(document));
  if (selected.length >= RAW_TEXT_MIN) return { status: "ok", source: "selection", ...fitToLimit(selected) };

  const part = (await extractBySite(location.hostname)) ?? extractGeneric();
  if (!part) return { status: "none" };
  if (part.imageOnly) return { status: "image" };
  const text = cleanExtracted(part.text);
  return text.length >= RAW_TEXT_MIN ? { status: "ok", source: "page", ...fitToLimit(text) } : { status: "none" };
}

// ── 문서·iframe ──

/** 같은 출처 iframe의 문서. 다른 출처면 null (권한을 넓히지 않고 드래그·붙여넣기로 안내한다) */
function frameDocument(frame: HTMLIFrameElement): Document | null {
  try {
    return frame.contentDocument;
  } catch {
    return null;
  }
}

function childDocuments(doc: Document): Document[] {
  return [...doc.querySelectorAll("iframe")].map(frameDocument).filter((d): d is Document => d?.body != null);
}

function selectionText(doc: Document): string {
  const own = doc.getSelection()?.toString() ?? "";
  if (own.trim()) return own;
  for (const child of childDocuments(doc)) {
    const text = selectionText(child);
    if (text.trim()) return text;
  }
  return "";
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const textOf = (el: HTMLElement | null | undefined) => el?.innerText ?? "";

function hasLargeImage(root: ParentNode): boolean {
  return [...root.querySelectorAll("img")].some((img) => img.naturalWidth >= 400 && img.naturalHeight >= 400);
}

/** 상세 본문 iframe을 읽는다. 아직 불러오는 중이면 잠시 기다린다 */
async function readDetailFrame(frame: HTMLIFrameElement | null | undefined): Promise<Part | null> {
  if (!frame) return null;
  const deadline = Date.now() + FRAME_WAIT_MS;
  for (;;) {
    const doc = frameDocument(frame);
    const text = doc?.body ? textOf(doc.body).trim() : "";
    if (doc?.readyState === "complete") {
      if (text.length >= IMAGE_POSTING_TEXT_MAX) return { text, imageOnly: false };
      if (hasLargeImage(doc)) return { text, imageOnly: true };
    }
    if (Date.now() >= deadline) return text ? { text, imageOnly: false } : null;
    await sleep(100);
  }
}

// ── 사이트별 ──

function extractBySite(host: string): Promise<Part | null> {
  const is = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  if (is("saramin.co.kr")) return extractSaramin();
  if (is("jobkorea.co.kr")) return extractJobKorea();
  if (is("wanted.co.kr")) return extractWanted();
  return Promise.resolve(null);
}

/** 화면에 가장 많이 보이는 요소 */
function mostVisible(elements: HTMLElement[]): HTMLElement | undefined {
  const visible = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  };
  return elements.reduce<HTMLElement | undefined>((best, el) => (best && visible(best) >= visible(el) ? best : el), undefined);
}

/** 사람인은 스크롤하면 다음 공고가 같은 페이지에 이어 붙는다 → 지금 보이는 공고만 읽는다 */
async function extractSaramin(): Promise<Part | null> {
  const posting = mostVisible([...document.querySelectorAll<HTMLElement>(".wrap_jv_cont")]);
  if (!posting) return null;
  const detail = await readDetailFrame(posting.querySelector<HTMLIFrameElement>("iframe.iframe_content"));
  if (!detail) return null;
  const block = (selector: string) => textOf(posting.querySelector<HTMLElement>(selector));
  // 머리글의 숫자만 있는 줄은 관심 등록 수라 매번 바뀐다
  const header = block(".jv_header").replace(/^\s*[\d,]+\s*$/gm, "");
  return {
    text: [header, block(".jv_summary"), detail.text, block(".jv_benefit"), block(".jv_howto"), block(".jv_location")].join("\n\n"),
    imageOnly: detail.imageOnly,
  };
}

async function extractJobKorea(): Promise<Part | null> {
  const main = document.querySelector<HTMLElement>("main");
  const frame = [...document.querySelectorAll("iframe")].find(
    (f) => /상세 모집 ?요강|공고 소개/.test(f.title) || f.src.includes("GI_Read_Comt_Ifrm"),
  );
  const detail = await readDetailFrame(frame);
  if (!main || !detail) return null;
  // "기업 정보"부터는 회사 소개·합격 자소서·추천 공고라 제외
  const summary = cutFrom(textOf(main), /^(기업 정보|본 채용정보는 .*)$/);
  return { text: `${summary}\n\n${detail.text}`, imageOnly: detail.imageOnly };
}

async function extractWanted(): Promise<Part | null> {
  // 클래스 이름 뒤의 해시는 배포마다 바뀔 수 있어 앞부분만 본다
  const root = document.querySelector<HTMLElement>('section[class*="JobContent_JobContent"]');
  if (!root) return null;
  // 자격요건·우대사항은 "상세 정보 더 보기"를 눌러야 화면에 생긴다
  const more = [...root.querySelectorAll("button")].find((b) => b.innerText.trim() === "상세 정보 더 보기");
  if (more) {
    const before = textOf(root).length;
    more.click();
    for (let i = 0; i < 20 && textOf(root).length <= before; i++) await sleep(50);
  }
  return { text: cutFrom(textOf(root), /^본 채용정보는 /), imageOnly: false };
}

// ── 그 밖의 사이트 ──

const SECTION_KEYWORDS = [/자격 ?요건|지원 ?자격/, /우대 ?(사항|조건)/, /(주요|담당) ?업무/, /모집 ?(부문|분야)/, /전형 ?(절차|방법)|채용 ?(절차|전형)/, /근무 ?(지|조건|형태)/, /복리 ?후생|복지/];
const keywordCount = (text: string) => SECTION_KEYWORDS.filter((k) => k.test(text)).length;

/** 공고 제목 단어가 2종류 이상 나오는 문서에서, 그 단어를 모두 담은 가장 작은 영역을 고른다 */
function extractGeneric(): Part | null {
  let best: { text: string; score: number } | null = null;
  for (const doc of [document, ...childDocuments(document)]) {
    const score = keywordCount(textOf(doc.body));
    if (score < 2 || (best && best.score >= score)) continue;
    let text = textOf(doc.body);
    for (const el of doc.querySelectorAll<HTMLElement>("article, main, section, div, td")) {
      const candidate = textOf(el);
      if (candidate.length < text.length && candidate.length >= RAW_TEXT_MIN && keywordCount(candidate) === score) text = candidate;
    }
    best = { text, score };
  }
  return best ? { text: `${document.title}\n\n${best.text}`, imageOnly: false } : null;
}
