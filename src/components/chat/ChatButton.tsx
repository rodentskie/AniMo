"use client"

import { Button, Icon, Text } from "@chakra-ui/react"
import { useEffect } from "react"
import { LuMessageCircle } from "react-icons/lu"
import { useChatStore } from "@/stores/chat"

export const CHAT_BUTTON_ID = "chat-button"

interface ChatButtonProps {
  userId: string
}

export function ChatButton({ userId }: ChatButtonProps) {
  const isOpen = useChatStore((state) => state.isOpen)
  const open = useChatStore((state) => state.open)
  const close = useChatStore((state) => state.close)
  const setUser = useChatStore((state) => state.setUser)

  // Starts a new conversation when someone else signs in on the same tab.
  useEffect(() => setUser(userId), [userId, setUser])

  return (
    <Button
      type="button"
      id={CHAT_BUTTON_ID}
      aria-label="Ask AniMo"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      size="md"
      rounded="full"
      bg="brand.900"
      color="white"
      borderColor="whiteAlpha.300"
      boxShadow="md"
      px={{ base: "0", md: "5" }}
      _hover={{ bg: "brand.800" }}
      onClick={isOpen ? close : open}
    >
      <Icon color="accent.400">
        <LuMessageCircle />
      </Icon>
      <Text as="span" hideBelow="md">
        Ask AniMo
      </Text>
    </Button>
  )
}
