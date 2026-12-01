"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { withAuditUser } from "@/lib/audit";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { BCRYPT_COST } from "@/types/auth";
import type { ActionResult } from "@/types/location";
import {
  ADMIN_ROLE_NAME,
  createUserSchema,
  temporaryPasswordSchema,
  updateUserSchema,
  userIdSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "@/types/user";

const USERS_PATH = "/settings/users";
const MANAGE_USERS = "iam:ManageUsers";
const DUPLICATE_EMAIL_ERROR = "Email already used";
const NOT_FOUND_ERROR = "User not found";
const ROLE_NOT_FOUND_ERROR = "One of the selected roles no longer exists";
const SELF_DEACTIVATE_ERROR = "You can't deactivate your own account";
const SELF_ADMIN_ERROR = `You can't remove your own ${ADMIN_ROLE_NAME} role`;
const LAST_ADMIN_ERROR = `At least one active user must keep the ${ADMIN_ROLE_NAME} role`;
const GENERIC_ERROR = "Something went wrong. Please try again.";

interface UserResult {
  id: string;
}

class UserActionError extends Error {}

type Tx = Prisma.TransactionClient;

function toErrorMessage(error: unknown): string {
  if (error instanceof UserActionError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return DUPLICATE_EMAIL_ERROR;
    if (error.code === "P2025") return NOT_FOUND_ERROR;
    if (error.code === "P2003") return ROLE_NOT_FOUND_ERROR;
  }
  console.error(error);
  return GENERIC_ERROR;
}

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new UserActionError(parsed.error.issues[0]?.message ?? "Invalid input");
  return parsed.data;
}

async function runUserAction(fn: (actorId: string) => Promise<UserResult>): Promise<ActionResult<UserResult>> {
  const actor = await authorize(MANAGE_USERS);
  if (!actor) return { success: false, error: PERMISSION_DENIED_ERROR };

  try {
    const data = await fn(actor.id);
    revalidatePath(USERS_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

// Locks the Admin role row so concurrent changes can't both pass the "last admin" check.
async function lockAdminRole(tx: Tx): Promise<string | null> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM roles WHERE name = ${ADMIN_ROLE_NAME} FOR UPDATE`;
  return rows[0]?.id ?? null;
}

async function isActiveAdmin(tx: Tx, userId: string, adminRoleId: string): Promise<boolean> {
  const count = await tx.userRole.count({ where: { userId, roleId: adminRoleId, user: { isActive: true } } });
  return count > 0;
}

async function assertAnotherActiveAdmin(tx: Tx, userId: string, adminRoleId: string): Promise<void> {
  const others = await tx.userRole.count({
    where: { roleId: adminRoleId, userId: { not: userId }, user: { isActive: true } },
  });
  if (others === 0) throw new UserActionError(LAST_ADMIN_ERROR);
}

// Called before a user loses the Admin role or is deactivated.
async function assertCanLoseAdmin(tx: Tx, actorId: string, userId: string, adminRoleId: string): Promise<void> {
  if (!(await isActiveAdmin(tx, userId, adminRoleId))) return;
  if (userId === actorId) throw new UserActionError(SELF_ADMIN_ERROR);
  await assertAnotherActiveAdmin(tx, userId, adminRoleId);
}

async function replaceRoles(tx: Tx, userId: string, roleIds: string[]): Promise<void> {
  await tx.userRole.deleteMany({ where: { userId, roleId: { notIn: roleIds } } });
  await tx.userRole.createMany({
    data: roleIds.map((roleId) => ({ userId, roleId })),
    skipDuplicates: true,
  });
}

export async function createUser(input: CreateUserInput): Promise<ActionResult<UserResult>> {
  return runUserAction(async (actorId) => {
    const { roleIds, password, ...data } = parseOrThrow(createUserSchema, input);
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    return withAuditUser(actorId, async (tx) => {
      const user = await tx.user.create({ data: { ...data, passwordHash }, select: { id: true } });
      await replaceRoles(tx, user.id, roleIds);
      return user;
    });
  });
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<ActionResult<UserResult>> {
  return runUserAction(async (actorId) => {
    const userId = parseOrThrow(userIdSchema, id);
    const { roleIds, ...data } = parseOrThrow(updateUserSchema, input);
    return withAuditUser(actorId, async (tx) => {
      const adminRoleId = await lockAdminRole(tx);
      if (adminRoleId && !roleIds.includes(adminRoleId)) {
        await assertCanLoseAdmin(tx, actorId, userId, adminRoleId);
      }
      const user = await tx.user.update({ where: { id: userId }, data, select: { id: true } });
      await replaceRoles(tx, userId, roleIds);
      return user;
    });
  });
}

export async function setUserActive(id: string, isActive: boolean): Promise<ActionResult<UserResult>> {
  return runUserAction(async (actorId) => {
    const userId = parseOrThrow(userIdSchema, id);
    const active = parseOrThrow(z.boolean(), isActive);
    if (!active && userId === actorId) throw new UserActionError(SELF_DEACTIVATE_ERROR);

    return withAuditUser(actorId, async (tx) => {
      if (!active) {
        const adminRoleId = await lockAdminRole(tx);
        if (adminRoleId) await assertCanLoseAdmin(tx, actorId, userId, adminRoleId);
      }
      // Incrementing tokenVersion on deactivation ends the user's sessions immediately.
      return tx.user.update({
        where: { id: userId },
        data: active ? { isActive: true } : { isActive: false, tokenVersion: { increment: 1 } },
        select: { id: true },
      });
    });
  });
}

export async function resetUserPassword(id: string, password: string): Promise<ActionResult<UserResult>> {
  return runUserAction(async (actorId) => {
    const userId = parseOrThrow(userIdSchema, id);
    const newPassword = parseOrThrow(temporaryPasswordSchema, password);
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    return withAuditUser(actorId, (tx) =>
      tx.user.update({
        where: { id: userId },
        data: { passwordHash, tokenVersion: { increment: 1 } },
        select: { id: true },
      }),
    );
  });
}
