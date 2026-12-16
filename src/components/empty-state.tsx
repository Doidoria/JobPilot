import type { ReactNode } from "react";

/** 데이터가 없을 때 보여주는 안내 (제목 + 설명 + 다음 행동) */
export function EmptyState({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center dark:border-neutral-700 dark:bg-neutral-900">
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-md text-sm text-neutral-500">{description}</p>}
      {children && <div className="mt-1 flex flex-wrap justify-center gap-2">{children}</div>}
    </section>
  );
}
