"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSkillCategory } from "@/lib/skills/category";
import { requireUser } from "@/lib/session";
import { checkRateLimit, rateLimitMessage } from "@/server/rate-limit";
import { categorizeEtcSkill } from "@/server/skills/categorize";
import { removeUserSkill, setUserSkillLevel, upsertUserSkill, USER_SKILLS_MAX } from "@/server/skills/user-skills";

const levelSchema = z.coerce.number().int().min(1).max(3);
const addSchema = z.object({
  name: z.string().trim().min(1, "기술명을 입력해 주세요.").max(50, "기술명은 50자 이하로 입력해 주세요."),
  level: levelSchema,
});

export type AddSkillState = { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

export async function addUserSkillAction(_prev: AddSkillState, formData: FormData): Promise<AddSkillState> {
  const user = await requireUser();
  // 사전에 없는 이름이면 공유 기술 사전에 추가되므로 횟수를 제한한다
  const rate = await checkRateLimit(user.id, "write");
  if (!rate.ok) return { status: "error", message: rateLimitMessage(rate.retryAfterSec) };
  const parsed = addSchema.safeParse({ name: formData.get("name"), level: formData.get("level") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "입력을 확인해 주세요." };

  const result = await upsertUserSkill(user.id, parsed.data.name, parsed.data.level);
  if (result.ok) {
    // 서버 액션 뒤에는 캐시를 무효화해야 목록이 새로 그려진다
    revalidatePath("/skills");
    return { status: "ok" };
  }
  return {
    status: "error",
    message:
      result.reason === "LIMIT"
        ? `보유 기술은 ${USER_SKILLS_MAX}개까지 등록할 수 있어요.`
        : "기술명을 확인해 주세요.",
  };
}

export type SkillActionResult = { ok: true } | { ok: false; message: string };

export async function changeUserSkillLevelAction(skillId: number, level: number): Promise<SkillActionResult> {
  const user = await requireUser();
  const parsedLevel = levelSchema.safeParse(level);
  if (!Number.isInteger(skillId) || !parsedLevel.success) return { ok: false, message: "올바르지 않은 값이에요." };
  return (await setUserSkillLevel(user.id, skillId, parsedLevel.data))
    ? { ok: true }
    : { ok: false, message: "기술을 찾을 수 없어요." };
}

export async function removeUserSkillAction(skillId: number): Promise<SkillActionResult> {
  const user = await requireUser();
  if (!Number.isInteger(skillId)) return { ok: false, message: "올바르지 않은 값이에요." };
  return (await removeUserSkill(user.id, skillId)) ? { ok: true } : { ok: false, message: "기술을 찾을 수 없어요." };
}

export async function categorizeSkillAction(skillId: number, category: string): Promise<SkillActionResult> {
  const user = await requireUser();
  const rate = await checkRateLimit(user.id, "write");
  if (!rate.ok) return { ok: false, message: rateLimitMessage(rate.retryAfterSec) };
  if (!Number.isInteger(skillId) || !isSkillCategory(category) || category === "ETC") {
    return { ok: false, message: "올바르지 않은 분류예요." };
  }

  const result = await categorizeEtcSkill(user.id, skillId, category);
  if (!result.ok) return { ok: false, message: "이 기술은 분류를 바꿀 수 없어요." };
  revalidatePath("/skills");
  revalidatePath("/skills/cleanup");
  return { ok: true };
}
