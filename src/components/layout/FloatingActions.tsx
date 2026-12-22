"use client"

import { IconButton } from "@chakra-ui/react"
import { useEffect, useState } from "react"
import { LuArrowUp } from "react-icons/lu"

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

// The Interactive Tour pill joins this stack when the guided tour (spec 20) ships.
export function FloatingActions() {
  const showBackToTop = useScrolledPast(SHOW_AFTER_PX)
  if (!showBackToTop) return null

  return (
    <IconButton
      aria-label="Back to top"
      position="fixed"
      bottom={{ base: "4", md: "6" }}
      right={{ base: "4", md: "6" }}
      zIndex="banner"
      size="md"
      rounded="full"
      variant="outline"
      bg="bg.surface"
      color="fg.heading"
      borderColor="border"
      boxShadow="md"
      _print={{ display: "none" }}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <LuArrowUp />
    </IconButton>
  )
}
