"use client"

import { HStack, IconButton, Stack, Text, Textarea } from "@chakra-ui/react"
import type { FormEvent, KeyboardEvent, RefObject } from "react"
import { LuSendHorizontal } from "react-icons/lu"
import { useChatStore } from "@/stores/chat"
import { CHAT_MESSAGE_MAX_LENGTH, type ChatQuota } from "@/types/chat"

const DISCLAIMER = "AI answers can be wrong. Questions are processed by Amazon Bedrock."

function quotaText({ limit, remaining }: ChatQuota): string {
  const noun = limit === 1 ? "message" : "messages"
  if (remaining > 0) return `${remaining} of ${limit} ${noun} left today`
  return `You've used all ${limit} ${noun} for today. Your limit resets at midnight.`
}

interface ChatInputProps {
  canSend: boolean
  inputRef: RefObject<HTMLTextAreaElement | null>
}

export function ChatInput({ canSend, inputRef }: ChatInputProps) {
  const draft = useChatStore((state) => state.draft)
  const isPending = useChatStore((state) => state.pending !== null)
  const error = useChatStore((state) => state.error)
  const quota = useChatStore((state) => state.quota)
  const setDraft = useChatStore((state) => state.setDraft)
  const send = useChatStore((state) => state.send)

  function submit() {
    if (canSend && !isPending) void send(draft)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }

  // Reaching the limit already has its own text below the box.
  const isLimitReached = quota?.remaining === 0

  return (
    <Stack asChild gap="2" w="full">
      <form onSubmit={handleSubmit}>
        {error && !isLimitReached && (
          <Text role="alert" fontSize="sm" color="danger.fg">
            {error}
          </Text>
        )}
        <HStack gap="2" align="flex-end">
          <Textarea
            ref={inputRef}
            aria-label="Your question"
            placeholder="Ask about AniMo or ARIMA"
            value={draft}
            maxLength={CHAT_MESSAGE_MAX_LENGTH}
            disabled={!canSend}
            autoresize
            rows={1}
            maxH="32"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <IconButton
            type="submit"
            aria-label="Send"
            variant="solid"
            colorPalette="brand"
            disabled={!canSend || isPending || draft.trim() === ""}
          >
            <LuSendHorizontal />
          </IconButton>
        </HStack>
        {quota && (
          <Text fontSize="xs" color={isLimitReached ? "fg" : "fg.muted"} aria-live="polite">
            {quotaText(quota)}
          </Text>
        )}
        <Text fontSize="xs" color="fg.muted">
          {DISCLAIMER}
        </Text>
      </form>
    </Stack>
  )
}
