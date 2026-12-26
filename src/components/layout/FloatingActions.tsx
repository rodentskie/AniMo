"use client"

import { HStack, Icon, IconButton, Text } from "@chakra-ui/react"
import { useEffect, useState } from "react"
import { LuArrowUp, LuCircleHelp } from "react-icons/lu"
import { TourButton } from "@/components/tour/TourButton"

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

export function FloatingActions() {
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
      <TourButton
        triggerId="floating"
        aria-label="Interactive Tour"
        size="md"
        rounded="full"
        bg="brand.900"
        color="white"
        borderColor="whiteAlpha.300"
        boxShadow="md"
        px={{ base: "0", md: "5" }}
        _hover={{ bg: "brand.800" }}
      >
        <Icon color="accent.400">
          <LuCircleHelp />
        </Icon>
        <Text as="span" hideBelow="md">
          Interactive Tour
        </Text>
      </TourButton>
    </HStack>
  )
}
