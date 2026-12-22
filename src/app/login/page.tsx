import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignInButton } from "@/components/auth-buttons";
import { safeReturnPath } from "@/lib/return-path";
import { getCurrentUser } from "@/lib/session";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
      <div className="flex flex-col gap-6 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="space-y-1">
          <p className="text-sm font-bold text-indigo-700 dark:text-indigo-300">JobPilot</p>
          <h1 className="text-2xl font-bold">로그인</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Google 계정으로 JobPilot을 시작하세요.
          </p>
        </div>
        <Suspense fallback={<div className="h-9" />}>
          <LoginAction searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginAction({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const returnTo = safeReturnPath((await searchParams).next);
  const user = await getCurrentUser();
  if (user) redirect(returnTo);
  return <SignInButton returnTo={returnTo} />;
}
