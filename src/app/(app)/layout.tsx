import { Suspense } from "react";
import { AppHeader } from "@/components/shell/app-header";
import { BottomTabs } from "@/components/shell/nav-links";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      {/* 모바일 하단 탭 높이만큼 여백 */}
      <div className="flex flex-1 flex-col pb-20 md:pb-0">{children}</div>
      <Suspense fallback={null}>
        <BottomTabs />
      </Suspense>
    </>
  );
}
