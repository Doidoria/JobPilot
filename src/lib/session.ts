import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Data Access Layer: 세션 확인은 항상 이 함수들을 거친다.
// 이후 모든 쿼리·Server Action은 여기서 받은 user.id로 소유를 검증한다.

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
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

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
