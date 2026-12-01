"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { withAuditUser } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { changePasswordSchema, profileSchema, type ChangePasswordInput, type ProfileInput } from "@/types/account";
import { BCRYPT_COST } from "@/types/auth";
import type { ActionResult } from "@/types/location";
const NOT_LOGGED_IN_ERROR = "Your session has expired. Please log in again.";
const WRONG_PASSWORD_ERROR = "Current password is incorrect";
const PASSWORD_CHANGED_ELSEWHERE_ERROR = "Your password was just changed. Please try again.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function updateProfile(input: ProfileInput): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: NOT_LOGGED_IN_ERROR };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await withAuditUser(user.id, (tx) =>
      tx.user.update({ where: { id: user.id }, data: parsed.data, select: { id: true } }),
    );
    // The name is shown in the user menu on every page.
    revalidatePath("/", "layout");
    return { success: true, data: null };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}

export async function changePassword(input: ChangePasswordInput): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: NOT_LOGGED_IN_ERROR };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { currentPassword, newPassword } = parsed.data;

  try {
    const { passwordHash } = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    if (!(await bcrypt.compare(currentPassword, passwordHash))) {
      return { success: false, error: WRONG_PASSWORD_ERROR };
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    // Matching on the old hash makes a concurrent password change fail instead of being overwritten.
    // Incrementing tokenVersion invalidates every existing session, including this one.
    const { count } = await withAuditUser(user.id, (tx) =>
      tx.user.updateMany({
        where: { id: user.id, passwordHash },
        data: { passwordHash: newHash, tokenVersion: { increment: 1 } },
      }),
    );
    if (count === 0) return { success: false, error: PASSWORD_CHANGED_ELSEWHERE_ERROR };

    return { success: true, data: null };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}
