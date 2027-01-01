import "server-only";
import { APIError } from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { MessageParam, Tool, ToolResultBlockParam, ToolUseBlock } from "@anthropic-ai/sdk/resources/messages";
import { z } from "zod";
import type { Bedrock } from "@/lib/bedrock";
import { CHAT_SYSTEM_PROMPT, CHAT_SYSTEM_PROMPT_WITH_DATA } from "@/lib/chat-context";
import type { ChatDb } from "@/lib/chat-db";
import type { ChatReply, ChatRequest } from "@/types/chat";

// Thinking counts toward this, so it is well above what a 120-word answer needs.
const MAX_TOKENS = 2048;
const MAX_QUERIES = 3;
// Shorter than the route's maxDuration, so a slow message still gets a proper error.
const DEADLINE_MS = 50_000;

export const OFF_TOPIC_ANSWER =
  "I can only help with AniMo, ARIMA and rice production estimates. Try asking how to run an estimation or what MAPE means.";

const OFF_TOPIC_REPLY: ChatReply = { onTopic: false, answer: OFF_TOPIC_ANSWER };

const LANGUAGE_FIELD = "Language of the user's latest message only, such as English or Filipino. Ignore earlier messages and query results.";
const ANSWER_FIELD = "The answer, written in that language";

// Naming the language first keeps a short follow-up from being answered in the language of the earlier messages.
const chatReplySchema = z.object({
  onTopic: z.boolean(),
  language: z.string().describe(LANGUAGE_FIELD),
  answer: z.string().describe(ANSWER_FIELD),
});
const queryInputSchema = z.object({ sql: z.string() });

const QUERY_TOOL: Tool = {
  name: "query_database",
  description: "Runs one read-only PostgreSQL SELECT on AniMo's saved data and returns the rows as JSON, one per line.",
  strict: true,
  input_schema: {
    type: "object",
    properties: { sql: { type: "string", description: "One SELECT statement" } },
    required: ["sql"],
    additionalProperties: false,
  },
};

// The same fields as chatReplySchema.
const REPLY_TOOL: Tool = {
  name: "reply",
  description:
    "Sends the final answer to the user and ends the conversation. Call it alone, only when no more lookups are needed.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      onTopic: { type: "boolean" },
      language: { type: "string", description: LANGUAGE_FIELD },
      answer: { type: "string", description: ANSWER_FIELD },
    },
    required: ["onTopic", "language", "answer"],
    additionalProperties: false,
  },
};

// A Bedrock failure after an earlier request for the same message, which was already billed.
export class BilledChatError extends Error {
  name = "BilledChatError";
}

interface ModelReply {
  stopReason: string | null;
  // Null when there is no usable reply.
  reply: ChatReply | null;
}

const toMessages = ({ history, message }: ChatRequest): MessageParam[] => [...history, { role: "user", content: message }];

async function answerFromHelp({ client, model }: Bedrock, request: ChatRequest, signal: AbortSignal): Promise<ModelReply> {
  const response = await client.messages.parse(
    {
      model,
      max_tokens: MAX_TOKENS,
      system: CHAT_SYSTEM_PROMPT,
      messages: toMessages(request),
      output_config: { effort: "low", format: zodOutputFormat(chatReplySchema) },
    },
    { signal },
  );
  return { stopReason: response.stop_reason, reply: response.stop_reason === "end_turn" ? response.parsed_output : null };
}

async function runTool(db: ChatDb, call: ToolUseBlock, canQuery: boolean): Promise<ToolResultBlockParam> {
  const respond = (content: string, isError = true): ToolResultBlockParam => ({
    type: "tool_result",
    tool_use_id: call.id,
    content,
    is_error: isError,
  });
  if (call.name !== QUERY_TOOL.name) return respond("Not sent. Read the query results first, then reply.");
  if (!canQuery) return respond("No queries left for this message. Reply with what you have.");

  const input = queryInputSchema.safeParse(call.input);
  if (!input.success) return respond("Invalid input.");
  const { content, isError } = await db.query(input.data.sql);
  return respond(content, isError);
}

// The model must call a tool each time: a query, or the reply. With a JSON reply instead, it sometimes answered
// "I'll look it up" without querying.
async function answerWithData({ client, model }: Bedrock, request: ChatRequest, db: ChatDb, signal: AbortSignal): Promise<ModelReply> {
  const messages = toMessages(request);
  let queries = 0;

  const ask = () =>
    client.messages.create(
      {
        model,
        max_tokens: MAX_TOKENS,
        system: CHAT_SYSTEM_PROMPT_WITH_DATA,
        messages,
        tools: [QUERY_TOOL, REPLY_TOOL],
        tool_choice: queries < MAX_QUERIES ? { type: "any" } : { type: "tool", name: REPLY_TOOL.name },
        output_config: { effort: "low" },
      },
      { signal },
    );

  let response = await ask();
  while (true) {
    const stopReason = response.stop_reason;
    if (stopReason !== "tool_use") return { stopReason, reply: null };

    const calls = response.content.filter((block) => block.type === "tool_use");
    const isQuerying = calls.some(({ name }) => name === QUERY_TOOL.name);
    // Out of queries, only the reply counts, so this always ends.
    if (!isQuerying || queries >= MAX_QUERIES) {
      const reply = calls.find(({ name }) => name === REPLY_TOOL.name);
      return { stopReason, reply: chatReplySchema.safeParse(reply?.input).data ?? null };
    }

    const results: ToolResultBlockParam[] = [];
    for (const call of calls) {
      results.push(await runTool(db, call, queries < MAX_QUERIES));
      if (call.name === QUERY_TOOL.name) queries++;
    }
    // Repeated after the results, or a follow-up is answered in the language of the earlier messages.
    const reminder = `The message to answer, in the language it is written in: ${JSON.stringify(request.message)}`;
    messages.push(
      { role: "assistant", content: response.content },
      { role: "user", content: [...results, { type: "text", text: reminder }] },
    );
    response = await ask().catch((error: unknown) => {
      throw error instanceof APIError ? new BilledChatError(`${error.name}, status ${error.status ?? "none"}`) : error;
    });
  }
}

// The model decides whether a message is on topic; this function enforces it. Throws when there is no usable answer.
// Without a database, the assistant only answers from the app's help content.
export async function askAssistant(bedrock: Bedrock, request: ChatRequest, db: ChatDb | null = null): Promise<ChatReply> {
  const signal = AbortSignal.timeout(DEADLINE_MS);
  const { stopReason, reply } = db
    ? await answerWithData(bedrock, request, db, signal)
    : await answerFromHelp(bedrock, request, signal);

  if (stopReason === "refusal") return OFF_TOPIC_REPLY;
  if (!reply) throw new Error(`Chat reply was not usable (stop reason: ${stopReason})`);

  // The model sometimes writes an answer even when it marks the message off topic. Never show it.
  if (!reply.onTopic) return OFF_TOPIC_REPLY;

  const answer = reply.answer.trim();
  if (!answer) throw new Error("Chat reply was empty");
  return { onTopic: true, answer };
}
