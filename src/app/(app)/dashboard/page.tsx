import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { DashboardStats } from "./dashboard-stats";
import { requireUser } from "@/lib/session";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-sm text-neutral-500">불러오는 중…</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  const user = await requireUser();
  return (
    <>
      <PageHeader
        title="대시보드"
        description={`${user.name ?? user.email}님, 환영합니다.`}
      />
      <DashboardStats userId={user.id} />
    </>
  );
}
