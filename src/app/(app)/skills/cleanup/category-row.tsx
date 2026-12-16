"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { categorizeSkillAction } from "@/app/actions/skills";
import { ASSIGNABLE_CATEGORIES, SKILL_CATEGORY_LABELS } from "@/lib/skills/category";

export function CategoryRow({ skillId, name }: { skillId: number; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <span className="font-medium">{name}</span>
      <select
        aria-label={`${name} 분류`}
        defaultValue=""
        disabled={pending}
        onChange={(e) => {
          const value = e.target.value;
          if (!value) return;
          setError(null);
          startTransition(async () => {
            const result = await categorizeSkillAction(skillId, value);
            if (result.ok) router.refresh();
            else setError(result.message);
          });
        }}
        className="ml-auto min-h-11 rounded-md border border-neutral-300 bg-white px-2 text-base disabled:opacity-50 sm:min-h-10 sm:text-sm dark:border-neutral-700 dark:bg-neutral-950"
      >
        <option value="">분류 선택…</option>
        {ASSIGNABLE_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {SKILL_CATEGORY_LABELS[c]}
          </option>
        ))}
      </select>
      {error && <span className="w-full text-xs text-red-600">{error}</span>}
    </li>
  );
}
