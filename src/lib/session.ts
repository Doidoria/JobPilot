import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { loginPath, type ReturnPath } from "@/lib/return-path";

// Data Access Layer: 세션 확인은 항상 이 함수들을 거친다.
// 이후 모든 쿼리·Server Action은 여기서 받은 user.id로 소유를 검증한다.

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js는 쿠키를 읽기 전에 crypto 난수를 만든다 → cacheComponents 프리렌더 경고.
  // 세션은 항상 요청 시점 값이므로 여기서 프리렌더를 멈춘다.
  await connection();
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;
  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
  };
}

/** returnTo: 로그인 후 돌아올 화면 (허용 목록에 있는 경로만) */
export async function requireUser(returnTo?: ReturnPath): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath(returnTo));
  return user;
}
