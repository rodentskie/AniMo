# Current Feature: AniMo Assistant (Bedrock Chatbot)

Spec: `context/features/21-chat-assistant.spec.md`

## Status

In Progress

## Goals

- **Chat button**: "Ask AniMo" replaces the floating Interactive Tour button; the tour still opens from Get Started, the home page and `/guide`
- **Bedrock client** (`src/lib/bedrock.ts`): `AnthropicBedrock` with Claude Haiku 5.5, created on first use, so missing variables only disable the chat (503)
- **Model context** (`src/lib/chat-context.ts`): system prompt built from the existing guide, FAQ, About and glossary content plus a short ARIMA section
- **Guardrail**: structured output `{ onTopic, answer }`; the server discards off-topic answers and refusals and returns a fixed message. Plain-text answers, no tools, no database access for the model
- **Daily limit** (`src/lib/chat-limit.ts`): `CHAT_DAILY_LIMIT` messages per user per day (default 5), reserved atomically before the model call and refunded only when the Bedrock request fails
- **Schema**: `ChatUsage` → `chat_usage` (count only); the migration also adds `chat:Use` to the Analyst and Viewer policies; the daily cleanup cron deletes rows older than 30 days
- **IAM**: `chat:Use`; without it the button is hidden and the API returns 403
- **API** (`/api/chat`): `GET` returns the limit and remaining messages; `POST` validates with Zod, then returns the answer or 400 / 401 / 403 / 429 / 502 / 503
- **Chat panel** (`src/components/chat/`, `src/stores/chat.ts`): card on desktop, full screen on phones; suggested questions, typing indicator, messages left, and limit, error and unavailable states; keyboard accessible
- **Copy**: `FEATURES.chat` flag, guide card, Privacy Policy and `database-schema.md`
- **`npm run check:chat-guardrail`**: at least 20 on-topic, off-topic and injection questions

## Notes

- Confirmed: the limit counts **messages**, not conversations; it applies to every role including Admin and resets at midnight Asia/Manila; conversations are **not saved**
- Off-topic messages and unusable replies count toward the limit; failed Bedrock requests don't
- API route instead of a Server Action, because Next.js runs Server Actions one at a time per client
- Pass `AWS_BEARER_TOKEN` to the SDK explicitly (it only looks for `AWS_BEARER_TOKEN_BEDROCK`); never log or expose it
- No streaming: the server must know `onTopic` before showing any text
- Chat state is in memory only; it survives page navigation and is cleared on reload and sign out
- Check AWS's current retention terms for Haiku 5.5 before writing the privacy text
- Out of scope: answering from the user's records, saved history, limits per role, streaming, voice, file or image input
- The full acceptance criteria are in the spec
