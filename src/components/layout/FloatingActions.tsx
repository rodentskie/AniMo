"use client"

import { HStack, IconButton } from "@chakra-ui/react"
import { useEffect, useState } from "react"
import { LuArrowUp } from "react-icons/lu"
import { ChatButton } from "@/components/chat/ChatButton"

const SHOW_AFTER_PX = 400

function useScrolledPast(threshold: number): boolean {
  const [scrolledPast, setScrolledPast] = useState(false)

  useEffect(() => {
    const update = () => setScrolledPast(window.scrollY > threshold)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [threshold])

  return scrolledPast
}

interface FloatingActionsProps {
  userId: string
  canChat: boolean
}

export function FloatingActions({ userId, canChat }: FloatingActionsProps) {
  const showBackToTop = useScrolledPast(SHOW_AFTER_PX)

  return (
    <HStack
      position="fixed"
      bottom={{ base: "4", md: "6" }}
      right={{ base: "4", md: "6" }}
      zIndex="banner"
      gap="3"
      _print={{ display: "none" }}
    >
      {showBackToTop && (
        <IconButton
          aria-label="Back to top"
          size="md"
          rounded="full"
          variant="outline"
          bg="bg.surface"
          color="fg.heading"
          borderColor="border"
          boxShadow="md"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <LuArrowUp />
        </IconButton>
      )}
      {canChat && <ChatButton userId={userId} />}
    </HStack>
  )
}
