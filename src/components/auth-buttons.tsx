import { signInWithGoogle, signOutAction } from "@/app/actions/auth";
import type { ReturnPath } from "@/lib/return-path";

// Server Component + Server Action 폼 → 클라이언트 JS 없이 동작
export function SignInButton({ returnTo }: { returnTo?: ReturnPath }) {
  return (
    <form action={signInWithGoogle}>
      {returnTo && <input type="hidden" name="next" value={returnTo} />}
      <button
        type="submit"
        className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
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
        className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border border-neutral-300 px-3 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
      >
        로그아웃
      </button>
    </form>
  );
}
