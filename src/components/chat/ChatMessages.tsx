"use client"

import { Box, Button, HStack, Spinner, Stack, Text } from "@chakra-ui/react"
import { useEffect, useRef } from "react"
import { useChatStore } from "@/stores/chat"
import type { ChatTurn } from "@/types/chat"

const GREETING = "Hi! I'm the AniMo Assistant. Ask me about using AniMo, ARIMA or rice production estimates."
const SUGGESTIONS = ["How do I run an estimation?", "What do p, d and q mean?", "How do I read MAPE?"]
const DATA_SUGGESTIONS = ["How do I run an estimation?", "Which location produces the most rice?", "How do I read MAPE?"]

function Bubble({ role, content }: ChatTurn) {
  const isUser = role === "user"
  return (
    <Box
      alignSelf={isUser ? "flex-end" : "flex-start"}
      maxW="85%"
      px="3.5"
      py="2.5"
      rounded="xl"
      bg={isUser ? "brand.solid" : "bg.muted"}
      color={isUser ? "brand.contrast" : "fg"}
      fontSize="sm"
      whiteSpace="pre-wrap"
      overflowWrap="anywhere"
    >
      <Text as="span" srOnly>
        {isUser ? "You: " : "AniMo: "}
      </Text>
      {content}
    </Box>
  )
}

interface ChatMessagesProps {
  canSend: boolean
}

export function ChatMessages({ canSend }: ChatMessagesProps) {
  const messages = useChatStore((state) => state.messages)
  const pending = useChatStore((state) => state.pending)
  const hasDataAccess = useChatStore((state) => state.hasDataAccess)
  const send = useChatStore((state) => state.send)
  const endRef = useRef<HTMLDivElement>(null)
  const isEmpty = messages.length === 0 && pending === null

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" })
  }, [messages.length, pending])

  return (
    <Stack gap="3" role="log" aria-live="polite" aria-label="Conversation">
      <Bubble role="assistant" content={GREETING} />
      {isEmpty && canSend && (
        <Stack gap="2" align="flex-start">
          {(hasDataAccess ? DATA_SUGGESTIONS : SUGGESTIONS).map((question) => (
            <Button key={question} type="button" size="sm" variant="outline" rounded="full" onClick={() => send(question)}>
              {question}
            </Button>
          ))}
        </Stack>
      )}
      {messages.map((message, index) => (
        <Bubble key={index} {...message} />
      ))}
      {pending !== null && (
        <>
          <Bubble role="user" content={pending} />
          <HStack gap="2" color="fg.muted" fontSize="sm">
            <Spinner size="xs" />
            AniMo is typing…
          </HStack>
        </>
      )}
      <Box ref={endRef} />
    </Stack>
  )
}
