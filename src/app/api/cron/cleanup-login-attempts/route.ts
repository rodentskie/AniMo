import type { NextRequest } from "next/server";
import { chatDay } from "@/lib/chat-limit";
import { prisma } from "@/lib/prisma";

const RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const cutoff = new Date(Date.now() - RETENTION_DAYS * DAY_MS);
  const { count } = await prisma.loginAttempt.deleteMany({
    where: { createdAt: { lt: cutoff } },
  });

  const chatUsage = await prisma.chatUsage.deleteMany({ where: { day: { lt: chatDay(cutoff) } } });

  return Response.json({ deleted: count, deletedChatUsage: chatUsage.count });
}
