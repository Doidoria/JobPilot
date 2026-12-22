// 로그인 후 돌아갈 수 있는 화면. 임의의 주소로 보내지 않도록 목록에 있는 경로만 허용한다 (오픈 리다이렉트 방지).
const DEFAULT_RETURN_PATH = "/dashboard";
const RETURN_PATHS = [DEFAULT_RETURN_PATH, "/postings/new"] as const;
export type ReturnPath = (typeof RETURN_PATHS)[number];

export function safeReturnPath(value: unknown): ReturnPath {
  return RETURN_PATHS.find((p) => p === value) ?? DEFAULT_RETURN_PATH;
}

export function loginPath(returnTo?: ReturnPath): string {
  return returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login";
}
