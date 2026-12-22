"use server";

import { signIn, signOut } from "@/auth";
import { safeReturnPath } from "@/lib/return-path";

export async function signInWithGoogle(formData: FormData): Promise<void> {
  // 폼 값은 바꿀 수 있으므로 허용 목록으로 다시 확인한다 (오픈 리다이렉트 방지)
  await signIn("google", { redirectTo: safeReturnPath(formData.get("next")) });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
