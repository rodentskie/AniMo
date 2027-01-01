"use client"

import { CloseButton, Dialog, Portal, useBreakpointValue } from "@chakra-ui/react"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { CHAT_BUTTON_ID } from "@/components/chat/ChatButton"
import { ChatInput } from "@/components/chat/ChatInput"
import { ChatMessages } from "@/components/chat/ChatMessages"
import { useChatStore } from "@/stores/chat"
import { useTourStore } from "@/stores/tour"

// Lives in the root layout, like the tour, because AppShell remounts on each navigation.
// A card above the chat button on larger screens, where the page stays usable; a full-screen dialog on phones.
export function ChatPanel() {
  const pathname = usePathname()
  const isOpen = useChatStore((state) => state.isOpen)
  const isUnavailable = useChatStore((state) => state.isUnavailable)
  const isLimitReached = useChatStore((state) => state.quota?.remaining === 0)
  const close = useChatStore((state) => state.close)
  const reset = useChatStore((state) => state.reset)
  const isTourOpen = useTourStore((state) => state.isOpen)
  const isPhone = useBreakpointValue({ base: true, md: false }) ?? false
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const canSend = !isUnavailable && !isLimitReached

  // The dialog only returns focus by itself when it is modal, which it isn't on larger screens.
  function dismiss() {
    close()
    requestAnimationFrame(() => document.getElementById(CHAT_BUTTON_ID)?.focus())
  }

  useEffect(() => {
    if (isTourOpen) close()
  }, [isTourOpen, close])

  // Signed out, or the session expired.
  useEffect(() => {
    if (pathname === "/login") reset()
  }, [pathname, reset])

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(details) => !details.open && dismiss()}
      modal={isPhone}
      trapFocus={isPhone}
      preventScroll={isPhone}
      closeOnInteractOutside={false}
      scrollBehavior="inside"
      initialFocusEl={() => inputRef.current}
      finalFocusEl={() => document.getElementById(CHAT_BUTTON_ID)}
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Positioner
          pointerEvents="none"
          alignItems={{ md: "flex-end" }}
          justifyContent={{ md: "flex-end" }}
          _print={{ display: "none" }}
        >
          <Dialog.Content
            pointerEvents="auto"
            m="0"
            mb={{ md: "20" }}
            me={{ md: "6" }}
            w={{ base: "100vw", md: "24rem" }}
            maxW="100vw"
            h={{ base: "100dvh", md: "min(36rem, calc(100dvh - 7rem))" }}
            maxH="100dvh"
            rounded={{ base: "none", md: "2xl" }}
            overflow="hidden"
            boxShadow="lg"
            borderWidth={{ md: "1px" }}
            borderColor="border"
          >
            <Dialog.Header bg="brand.900" color="white" px="5" py="4">
              <Dialog.Title fontSize="md">AniMo Assistant</Dialog.Title>
              <Dialog.CloseTrigger asChild top="2.5" insetEnd="3">
                <CloseButton size="sm" color="white" aria-label="Close chat" _hover={{ bg: "whiteAlpha.200" }} />
              </Dialog.CloseTrigger>
            </Dialog.Header>
            <Dialog.Body px="4" py="4">
              <ChatMessages canSend={canSend} />
            </Dialog.Body>
            <Dialog.Footer px="4" py="3" borderTopWidth="1px" borderColor="border.subtle">
              <ChatInput canSend={canSend} inputRef={inputRef} />
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
