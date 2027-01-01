import { APIError } from "@anthropic-ai/sdk";
import type { NextRequest } from "next/server";
import { getBedrock } from "@/lib/bedrock";
import { askAssistant } from "@/lib/chat";
import { getChatQuota, refundChatMessage, reserveChatMessage, type ChatReservation } from "@/lib/chat-limit";
import { can, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { CHAT_USE } from "@/lib/iam";
import { getCurrentUser } from "@/lib/session";
import { chatRequestSchema, type ChatAnswer, type ChatQuota, type ChatResponse } from "@/types/chat";
import type { CurrentUser } from "@/types/iam";

const SIGNED_OUT_ERROR = "Please sign in again.";
const UNAVAILABLE_ERROR = "The assistant isn't available right now.";
const LIMIT_ERROR = "You've reached your message limit for today.";
const FAILED_ERROR = "The assistant couldn't answer. Please try again.";

function respond<T>(body: ChatResponse<T>, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const fail = (error: string, status: number, data?: ChatQuota) => respond<ChatQuota>({ success: false, error, data }, status);

// The user, or the response to send when they can't use the chat.
async function authorizeChat(): Promise<CurrentUser | Response> {
  const user = await getCurrentUser();
  if (!user) return fail(SIGNED_OUT_ERROR, 401);
  if (!can(user, CHAT_USE)) return fail(PERMISSION_DENIED_ERROR, 403);
  return user;
}

// Never logs the message text or request headers.
function logError(error: unknown): void {
  if (error instanceof APIError) console.error(`Chat request failed: ${error.name}, status ${error.status ?? "none"}`);
  else console.error("Chat request failed:", error instanceof Error ? error.name : "unknown error");
}

export async function GET() {
  const user = await authorizeChat();
  if (user instanceof Response) return user;
  if (!getBedrock()) return fail(UNAVAILABLE_ERROR, 503);

  try {
    return respond<ChatQuota>({ success: true, data: await getChatQuota(user.id) });
  } catch (error) {
    logError(error);
    return fail(FAILED_ERROR, 500);
  }
}

export async function POST(request: NextRequest) {
  const user = await authorizeChat();
  if (user instanceof Response) return user;

  const parsed = chatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 400);

  const bedrock = getBedrock();
  if (!bedrock) return fail(UNAVAILABLE_ERROR, 503);

  let reservation: ChatReservation | null = null;
  try {
    reservation = await reserveChatMessage(user.id);
    const { day, ...quota } = reservation;
    if (!day) return fail(LIMIT_ERROR, 429, quota);

    const reply = await askAssistant(bedrock, parsed.data);
    return respond<ChatAnswer>({ success: true, data: { ...reply, ...quota } });
  } catch (error) {
    logError(error);
    if (!reservation?.day) return fail(FAILED_ERROR, 502);

    const { day, limit, remaining } = reservation;
    // Only a failed request is given back. An unusable reply was still billed, so refunding it would bypass the limit.
    if (!(error instanceof APIError)) return fail(FAILED_ERROR, 502, { limit, remaining });
    await refundChatMessage(user.id, day).catch(logError);
    return fail(FAILED_ERROR, 502, { limit, remaining: remaining + 1 });
  }
}
