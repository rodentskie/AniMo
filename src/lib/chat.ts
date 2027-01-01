import "server-only";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Bedrock } from "@/lib/bedrock";
import { CHAT_SYSTEM_PROMPT } from "@/lib/chat-context";
import type { ChatReply, ChatRequest } from "@/types/chat";

// Thinking counts toward this, so it is well above what a 120-word answer needs.
const MAX_TOKENS = 2048;

export const OFF_TOPIC_ANSWER =
  "I can only help with AniMo, ARIMA and rice production estimates. Try asking how to run an estimation or what MAPE means.";

const OFF_TOPIC_REPLY: ChatReply = { onTopic: false, answer: OFF_TOPIC_ANSWER };

const chatReplySchema = z.object({ onTopic: z.boolean(), answer: z.string() });

// The model decides whether a message is on topic; this function enforces it. Throws when there is no usable answer.
export async function askAssistant({ client, model }: Bedrock, { message, history }: ChatRequest): Promise<ChatReply> {
  const response = await client.messages.parse({
    model,
    max_tokens: MAX_TOKENS,
    system: CHAT_SYSTEM_PROMPT,
    messages: [...history, { role: "user", content: message }],
    output_config: { effort: "low", format: zodOutputFormat(chatReplySchema) },
  });

  if (response.stop_reason === "refusal") return OFF_TOPIC_REPLY;

  const reply = response.parsed_output;
  if (response.stop_reason !== "end_turn" || !reply) {
    throw new Error(`Chat reply was not usable (stop reason: ${response.stop_reason})`);
  }

  // The model sometimes writes an answer even when it marks the message off topic. Never show it.
  if (!reply.onTopic) return OFF_TOPIC_REPLY;

  const answer = reply.answer.trim();
  if (!answer) throw new Error("Chat reply was empty");
  return { onTopic: true, answer };
}
