import { signInWithGoogle, signOutAction } from "@/app/actions/auth";

// Server Component + Server Action 폼 → 클라이언트 JS 없이 동작
export function SignInButton() {
  return (
    <form action={signInWithGoogle}>
      <button
        type="submit"
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
      >
        Google로 로그인
      </button>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
      >
        로그아웃
      </button>
    </form>
  );
}
