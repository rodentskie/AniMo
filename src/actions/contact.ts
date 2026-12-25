"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { CONTACT_DELETE, CONTACT_READ, CONTACT_SUBMIT } from "@/lib/iam";
import { prisma } from "@/lib/prisma";
import {
  contactMessageIdSchema,
  contactMessageSchema,
  type ContactMessageInput,
  type ContactMessageResult,
} from "@/types/contact";
import type { ActionResult } from "@/types/location";

const SETTINGS_PATH = "/settings";
const MESSAGES_PATH = "/settings/messages";
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_ERROR = "You've sent several messages recently. Please try again later.";
const NOT_FOUND_ERROR = "Message not found";
const GENERIC_ERROR = "Something went wrong. Please try again.";

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NOT_FOUND_ERROR;
  console.error(error);
  return GENERIC_ERROR;
}

// The Settings page shows the unread count.
function revalidateInbox(): void {
  revalidatePath(SETTINGS_PATH);
  revalidatePath(MESSAGES_PATH);
}

async function isRateLimited(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recent = await prisma.contactMessage.count({ where: { userId, createdAt: { gte: since } } });
  return recent >= RATE_LIMIT_MAX;
}

// contact_messages isn't audited, so these writes need no withAuditUser transaction.
export async function submitContactMessage(input: ContactMessageInput): Promise<ActionResult<ContactMessageResult>> {
  const user = await authorize(CONTACT_SUBMIT);
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };

  try {
    if (await isRateLimited(user.id)) return { success: false, error: RATE_LIMIT_ERROR };

    const data = await prisma.contactMessage.create({
      data: { ...parsed.data, userId: user.id },
      select: { id: true },
    });
    revalidateInbox();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

export async function markContactMessageRead(id: string, isRead: boolean): Promise<ActionResult<ContactMessageResult>> {
  const user = await authorize(CONTACT_READ);
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = z.object({ id: contactMessageIdSchema, isRead: z.boolean() }).safeParse({ id, isRead });
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };

  try {
    const data = await prisma.contactMessage.update({
      where: { id: parsed.data.id },
      data: { readAt: parsed.data.isRead ? new Date() : null },
      select: { id: true },
    });
    revalidateInbox();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

export async function deleteContactMessage(id: string): Promise<ActionResult<ContactMessageResult>> {
  const user = await authorize(CONTACT_DELETE);
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = contactMessageIdSchema.safeParse(id);
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error) };

  try {
    const data = await prisma.contactMessage.delete({ where: { id: parsed.data }, select: { id: true } });
    revalidateInbox();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}
