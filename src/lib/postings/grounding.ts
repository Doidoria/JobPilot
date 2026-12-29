// AI가 돌려준 값을 원문·규칙에 맞춰 결정적으로 다듬는 순수 함수들.
// 프롬프트에 규칙을 적어도 모델이 가끔 어기므로(전체 주소, 원문에 없는 마감일 등) 코드로 한 번 더 막는다.

const SIDO: Readonly<Record<string, string>> = {
  서울특별시: "서울",
  서울시: "서울",
  부산광역시: "부산",
  대구광역시: "대구",
  인천광역시: "인천",
  광주광역시: "광주",
  대전광역시: "대전",
  울산광역시: "울산",
  세종특별자치시: "세종",
  경기도: "경기",
  강원도: "강원",
  강원특별자치도: "강원",
  충청북도: "충북",
  충청남도: "충남",
  전라북도: "전북",
  전북특별자치도: "전북",
  전라남도: "전남",
  경상북도: "경북",
  경상남도: "경남",
  제주도: "제주",
  제주특별자치도: "제주",
};
const SIDO_SHORT = new Set(Object.values(SIDO));

/**
 * 근무지를 "시·도 시·군·구"로 줄인다. 예: "서울특별시 관악구 문성로 199-1" → "서울 관악구",
 * "경기 성남시 분당구 야탑로 …" → "경기 성남시". 시·도로 시작하지 않으면 그대로 둔다(사용자 입력·해외 등).
 */
export function normalizeLocation(value: string | null): string | null {
  if (value === null) return null;
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const sido = SIDO[tokens[0]] ?? (SIDO_SHORT.has(tokens[0]) ? tokens[0] : null);
  if (!sido) return value.trim();
  if (sido === "세종") return "세종";
  const next = tokens[1];
  return next && /(시|군|구)$/.test(next) ? `${sido} ${next}` : sido;
}

/** 원문에 나오는 날짜들: 연도까지 있는 것은 YYYY-MM-DD, 연도 없는 것은 MM-DD */
function datesIn(text: string): { full: Set<string>; monthDay: Set<string> } {
  const pad = (n: string) => n.padStart(2, "0");
  const full = new Set<string>();
  const monthDay = new Set<string>();
  for (const m of text.matchAll(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/g)) {
    full.add(`${m[1]}-${pad(m[2])}-${pad(m[3])}`);
  }
  for (const m of text.matchAll(/(\d{1,2})\s*(?:월|[.\-/])\s*(\d{1,2})\s*일?/g)) {
    monthDay.add(`${pad(m[1])}-${pad(m[2])}`);
  }
  return { full, monthDay };
}

/**
 * AI가 준 마감일이 원문에 실제로 나오는지 확인한다. "채용시 마감"인데 날짜를 지어낸 경우를 걸러낸다.
 * 연도 없는 표기("1월 15일", "01.15")도 인정한다(연도는 모델이 오늘 기준으로 채움).
 */
export function deadlineInText(deadline: string, text: string): boolean {
  const { full, monthDay } = datesIn(text);
  return full.has(deadline) || monthDay.has(deadline.slice(5));
}

/** 원문에 "수습"이 없는데 고용 조건 메모에 수습 기간이 붙은 경우 그 부분만 뗀다 */
export function dropUngroundedProbation(note: string | null, text: string): string | null {
  if (note === null || text.includes("수습") || !note.includes("수습")) return note;
  const cleaned = note
    .replace(/\(\s*수습[^)]*\)/g, "")
    .replace(/[,·/]?\s*수습\s*(기간)?\s*\d*\s*(개월|주)?/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,·/]+|[\s,·/]+$/g, "")
    .trim();
  return cleaned === "" ? null : cleaned;
}

const EDUCATION_RE =
  /(초대졸|전문학사|대졸|대학교?\s*졸업|학사|석사|박사)\s*(\([^)\n]{0,12}\))?\s*이상(?![^\n]{0,12}우대)/g;

/**
 * 원문의 학력 제한. 서로 다른 학력이 섞여 있거나(포지션별로 다름) "학력 무관"이 함께 있으면
 * 어느 쪽인지 코드로 정할 수 없으므로 null.
 */
export function educationInText(text: string): string | null {
  if (/학력\s*(및\s*전공\s*)?무관/.test(text)) return null;
  const levels = new Set<string>();
  for (const [, word, paren = ""] of text.matchAll(EDUCATION_RE)) {
    if (word === "석사" || word === "박사") levels.add(`${word} 이상`);
    else if (word === "초대졸" || word === "전문학사" || /[23]\s*년/.test(paren)) levels.add("초대졸 이상");
    else levels.add("대졸(4년제) 이상");
  }
  return levels.size === 1 ? [...levels][0] : null;
}

/** AI가 뽑은 자격요건에 학력 항목이 없고 원문에 학력 제한이 있으면 맨 앞에 넣는다 */
export function withEducation(requirements: readonly string[], text: string): string[] {
  if (requirements.some((r) => /학력|대졸|대학|학사|석사|박사/.test(r))) return [...requirements];
  const education = educationInText(text);
  return education ? [education, ...requirements] : [...requirements];
}
