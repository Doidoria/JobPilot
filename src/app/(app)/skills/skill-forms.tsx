"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import {
  addUserSkillAction,
  changeUserSkillLevelAction,
  removeUserSkillAction,
  type AddSkillState,
} from "@/app/actions/skills";
import { buttonClass, inputClass } from "@/components/postings/styles";
import { LEVEL_LABELS } from "@/lib/matching";
import { isSkillCategory, SKILL_CATEGORY_LABELS } from "@/lib/skills/category";

const LEVELS = [1, 2, 3] as const;

export function AddSkillForm({ skillNames }: { skillNames: string[] }) {
  const [state, action, pending] = useActionState<AddSkillState, FormData>(addUserSkillAction, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          name="name"
          list="skill-names"
          required
          maxLength={50}
          placeholder="예: React, 스프링부트, Docker"
          aria-label="기술명"
          className={`${inputClass} max-w-xs`}
        />
        <datalist id="skill-names">
          {skillNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <select name="level" defaultValue="2" aria-label="레벨" className={`${inputClass} w-24`}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l]}
            </option>
          ))}
        </select>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "추가 중…" : "추가"}
        </button>
      </div>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
    </form>
  );
}

export function SkillRow({ skillId, name, category, level }: { skillId: number; name: string; category: string; level: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(task: () => Promise<{ ok: true } | { ok: false; message: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await task();
      if (result.ok) router.refresh();
      else setError(result.message);
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800">
      <span className="font-medium">{name}</span>
      <span className="text-xs text-neutral-500">{isSkillCategory(category) ? SKILL_CATEGORY_LABELS[category] : category}</span>
      <span className="ml-auto flex items-center gap-2">
        <select
          aria-label={`${name} 레벨`}
          value={level}
          disabled={pending}
          onChange={(e) => run(() => changeUserSkillLevelAction(skillId, Number(e.target.value)))}
          className="rounded-md border border-neutral-300 bg-transparent px-1.5 py-1 text-xs disabled:opacity-50 dark:border-neutral-700"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => removeUserSkillAction(skillId))}
          aria-label={`${name} 삭제`}
          className="text-xs text-red-600 disabled:opacity-50"
        >
          삭제
        </button>
      </span>
      {error && <span className="w-full text-xs text-red-600">{error}</span>}
    </li>
  );
}
