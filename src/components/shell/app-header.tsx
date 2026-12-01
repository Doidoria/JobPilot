import { Suspense } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/session";
import { TopNav } from "./nav-links";

// 세션 읽기는 Suspense 안에서 (cacheComponents)
async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-32 truncate text-sm text-neutral-600 lg:inline dark:text-neutral-400">
        {user.name ?? user.email}
      </span>
      <SignOutButton />
    </div>
  );
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/dashboard" className="mr-1 text-base font-bold tracking-tight text-indigo-700 dark:text-indigo-300">
          JobPilot
        </Link>
        <Suspense fallback={null}>
          <TopNav />
        </Suspense>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/postings/new"
            className="inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-500"
          >
            + 공고 등록
          </Link>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
