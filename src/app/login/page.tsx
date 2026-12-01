import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignInButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/session";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16 sm:px-6 sm:py-24">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">로그인</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Google 계정으로 JobPilot을 시작하세요.
        </p>
      </div>
      <Suspense fallback={<div className="h-9" />}>
        <LoginAction />
      </Suspense>
    </main>
  );
}

async function LoginAction() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return <SignInButton />;
}
