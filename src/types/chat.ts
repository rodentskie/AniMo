import { z } from "zod";

export const CHAT_MESSAGE_MAX_LENGTH = 500;
export const CHAT_HISTORY_MAX_ENTRIES = 6;
export const CHAT_HISTORY_ENTRY_MAX_LENGTH = 2000;

const chatTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(CHAT_HISTORY_ENTRY_MAX_LENGTH),
});

// Complete question-and-answer pairs: user, assistant, user, assistant…
const chatHistorySchema = z
  .array(chatTurnSchema)
  .max(CHAT_HISTORY_MAX_ENTRIES)
  .refine(
    (turns) => turns.length % 2 === 0 && turns.every((turn, index) => turn.role === (index % 2 === 0 ? "user" : "assistant")),
    "Invalid chat history",
  );

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Enter a question")
    .max(CHAT_MESSAGE_MAX_LENGTH, `Questions can have up to ${CHAT_MESSAGE_MAX_LENGTH} characters`),
  history: chatHistorySchema,
});

export type ChatTurn = z.infer<typeof chatTurnSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export interface ChatReply {
  onTopic: boolean;
  answer: string;
}

export interface ChatQuota {
  limit: number;
  remaining: number;
}

export interface ChatStatus extends ChatQuota {
  // Whether the assistant can look up saved data for this user.
  hasDataAccess: boolean;
}

export type ChatAnswer = ChatReply & ChatQuota;

export interface ChatResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
