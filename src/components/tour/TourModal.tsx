"use client"

import { Box, Button, Circle, CloseButton, Dialog, Flex, HStack, Icon, Portal, Progress, Stack, Text } from "@chakra-ui/react"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import { LuChevronLeft, LuChevronRight, LuCircleCheck } from "react-icons/lu"
import { Mascot } from "@/components/home/MascotGuide"
import { TourSpotlight } from "@/components/tour/TourSpotlight"
import { findVisible, useTourTarget } from "@/hooks/use-tour-target"
import type { TourStep } from "@/lib/tour-steps"
import { useTourStore } from "@/stores/tour"

// The button that opened the tour. The page may have changed since, so any other tour button will do.
function getReturnFocusEl(): HTMLElement | null {
  const { triggerId } = useTourStore.getState()
  if (!triggerId) return null
  return findVisible(`[data-tour-trigger="${triggerId}"]`) ?? findVisible("[data-tour-trigger]")
}

function TourHeader({ number, total }: { number: number; total: number }) {
  return (
    <>
      <Dialog.Header bg="brand.900" color="white" alignItems="center" gap="3" px="6" py="4">
        <Circle size="8" bg="accent.400" color="brand.900" fontWeight="bold" fontSize="sm" aria-hidden="true">
          {number}
        </Circle>
        <Text fontWeight="semibold">
          Step {number} of {total}
        </Text>
        <Dialog.CloseTrigger asChild top="3.5" insetEnd="4">
          <CloseButton size="sm" color="white" aria-label="Close tour" _hover={{ bg: "whiteAlpha.200" }} />
        </Dialog.CloseTrigger>
      </Dialog.Header>
      <Progress.Root value={number} max={total} size="xs" aria-label="Tour progress">
        <Progress.Track bg="brand.100" rounded="none" shadow="none">
          <Progress.Range bg="brand.700" transition="width 0.3s ease" />
        </Progress.Track>
      </Progress.Root>
    </>
  )
}

interface TourBodyProps {
  step: TourStep
  isFirst: boolean
  isLast: boolean
}

function TourBody({ step, isFirst, isLast }: TourBodyProps) {
  return (
    <Dialog.Body px="6" pt="6" pb="5" aria-live="polite">
      <Flex gap="6" align="center" justify="space-between">
        <Stack gap="2">
          <HStack gap="3">
            {isLast && (
              <Icon boxSize="7" color="brand.fg" aria-hidden="true">
                <LuCircleCheck />
              </Icon>
            )}
            <Dialog.Title fontFamily="heading" fontWeight="800" fontSize="2xl" lineHeight="1.2" color="fg.heading">
              {step.title}
            </Dialog.Title>
          </HStack>
          <Dialog.Description fontSize="md" color="fg">
            {step.body}
          </Dialog.Description>
        </Stack>
        {(isFirst || isLast) && (
          <Box flexShrink="0" pt="3" px="1">
            <Mascot />
          </Box>
        )}
      </Flex>
    </Dialog.Body>
  )
}

export function TourModal() {
  const router = useRouter()
  const pathname = usePathname()
  const { isOpen, step: index, steps, next, back, close } = useTourStore()
  const nextRef = useRef<HTMLButtonElement>(null)

  const step = steps[Math.min(index, steps.length - 1)]
  const isFirst = index === 0
  const isLast = index === steps.length - 1
  const target = useTourTarget(isOpen && pathname === step.route ? (step.target ?? null) : null)

  // The browser's Back / Forward buttons leave the tour. This must not depend on the pathname: Next.js
  // re-renders during the popstate event, and a listener re-attached at that point would miss it.
  useEffect(() => {
    if (!isOpen) return
    window.addEventListener("popstate", close)
    return () => window.removeEventListener("popstate", close)
  }, [isOpen, close])

  // An expired session redirects to the sign-in page, where the tour doesn't belong.
  useEffect(() => {
    if (isOpen && pathname === "/login") close()
  }, [isOpen, pathname, close])

  // Back is disabled on step 1, which would drop its focus.
  useEffect(() => {
    if (isOpen && isFirst) nextRef.current?.focus({ preventScroll: true })
  }, [isOpen, isFirst])

  function move(nextIndex: number, update: () => void) {
    update()
    const { route } = steps[nextIndex]
    if (route !== pathname) router.push(route)
  }

  return (
    <>
      {isOpen && <TourSpotlight target={target} />}
      <Dialog.Root
        open={isOpen}
        onOpenChange={(details) => !details.open && close()}
        placement={{ base: step.target ? "bottom" : "center", md: "center" }}
        // The page stays scrollable behind the card; the ring follows its target.
        preventScroll={false}
        closeOnInteractOutside={false}
        initialFocusEl={() => nextRef.current}
        finalFocusEl={getReturnFocusEl}
      >
        <Portal>
          <Dialog.Positioner pointerEvents="none" w="full" px="4">
            <Dialog.Content
              maxW="35rem"
              rounded="2xl"
              overflow="hidden"
              pointerEvents="auto"
              css={{ "--dialog-base-margin": { base: step.target ? "spacing.4" : "auto", md: "auto" } }}
            >
              <TourHeader number={index + 1} total={steps.length} />
              <TourBody step={step} isFirst={isFirst} isLast={isLast} />
              <Dialog.Footer flexWrap="wrap" justifyContent="space-between" mx="6" px="0" pt="4" pb="5" borderTopWidth="1px" borderColor="border.subtle">
                <Button variant="ghost" size="sm" color="fg.muted" ml="-3" onClick={close}>
                  Skip Tour
                </Button>
                <HStack gap="2" ml="auto">
                  <Button variant="outline" size="sm" disabled={isFirst} onClick={() => move(index - 1, back)}>
                    <LuChevronLeft /> Back
                  </Button>
                  <Button ref={nextRef} variant="solid" size="sm" onClick={isLast ? close : () => move(index + 1, next)}>
                    {isLast ? "Start Exploring AniMo" : "Next"} <LuChevronRight />
                  </Button>
                </HStack>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  )
}
