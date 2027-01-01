import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { ChatQuota } from "@/types/chat";

const DEFAULT_DAILY_LIMIT = 5;
const TIME_ZONE = "Asia/Manila";

const dailyLimitSchema = z.string().trim().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1));

// en-CA formats dates as yyyy-mm-dd.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export interface ChatReservation extends ChatQuota {
  // Null when the daily limit is reached. Otherwise the day the message was counted on, for refunds.
  day: Date | null;
}

export function getDailyLimit(value = process.env.CHAT_DAILY_LIMIT): number {
  if (!value?.trim()) return DEFAULT_DAILY_LIMIT;
  const parsed = dailyLimitSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  console.warn(`CHAT_DAILY_LIMIT must be a whole number of 1 or more. Using ${DEFAULT_DAILY_LIMIT}.`);
  return DEFAULT_DAILY_LIMIT;
}

// The calendar day in the Philippines, as the UTC midnight Prisma uses for a DATE column.
export function chatDay(now = new Date()): Date {
  return new Date(`${dayFormat.format(now)}T00:00:00.000Z`);
}

async function getQuota(userId: string, day: Date, limit: number): Promise<ChatQuota> {
  const usage = await prisma.chatUsage.findUnique({ where: { userId_day: { userId, day } }, select: { count: true } });
  return { limit, remaining: Math.max(limit - (usage?.count ?? 0), 0) };
}

export function getChatQuota(userId: string): Promise<ChatQuota> {
  return getQuota(userId, chatDay(), getDailyLimit());
}

// Counts the message before the model is called. The conditional update is atomic, so parallel requests can't pass the limit.
export async function reserveChatMessage(userId: string): Promise<ChatReservation> {
  const day = chatDay();
  const limit = getDailyLimit();

  // ON CONFLICT DO NOTHING. An upsert can fail when two first messages of the day arrive together.
  await prisma.chatUsage.createMany({ data: { userId, day }, skipDuplicates: true });
  const { count } = await prisma.chatUsage.updateMany({
    where: { userId, day, count: { lt: limit } },
    data: { count: { increment: 1 } },
  });
  if (count === 0) return { day: null, limit, remaining: 0 };

  return { day, ...(await getQuota(userId, day, limit)) };
}

export async function refundChatMessage(userId: string, day: Date): Promise<void> {
  await prisma.chatUsage.updateMany({ where: { userId, day, count: { gt: 0 } }, data: { count: { decrement: 1 } } });
}
