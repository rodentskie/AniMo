"use client"

import { Box, Portal } from "@chakra-ui/react"
import { useEffect, useLayoutEffect, useRef } from "react"

const RING_PADDING = 8
// Keeps the ring on screen around full-width targets on phones.
const SCREEN_MARGIN = 4
// Space for the sticky navbar when a target is scrolled to the top.
const TOP_OFFSET = 88
// Matches the `md` breakpoint; below it the card sits at the bottom of the screen.
const WIDE_SCREEN_QUERY = "(min-width: 48rem)"

function scrollToTarget(target: HTMLElement) {
  // Targets in the sticky navbar are always on screen.
  if (target.closest("header")) return
  const rect = target.getBoundingClientRect()
  const isWide = window.matchMedia(WIDE_SCREEN_QUERY).matches
  // Centered when it fits; otherwise its top goes just below the navbar.
  const offset = isWide ? Math.max(TOP_OFFSET, (window.innerHeight - rect.height) / 2) : TOP_OFFSET
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  window.scrollTo({ top: window.scrollY + rect.top - offset, behavior: reduceMotion ? "auto" : "smooth" })
}

function placeRing(ring: HTMLElement, target: HTMLElement) {
  const rect = target.getBoundingClientRect()
  const left = Math.max(rect.left - RING_PADDING, SCREEN_MARGIN)
  const right = Math.min(rect.right + RING_PADDING, document.documentElement.clientWidth - SCREEN_MARGIN)
  ring.style.transform = `translate(${left}px, ${rect.top - RING_PADDING}px)`
  ring.style.width = `${right - left}px`
  ring.style.height = `${rect.height + RING_PADDING * 2}px`
}

interface TourRingProps {
  target: HTMLElement
}

// The ring's huge shadow is the backdrop, so the target itself stays undimmed.
// It is positioned directly on the DOM node, to follow scrolling without re-rendering.
function TourRing({ target }: TourRingProps) {
  const ringRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    let frame = 0
    const place = () => {
      if (ringRef.current) placeRing(ringRef.current, target)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    place()

    // The body is observed too: content loading above the target moves it without resizing it.
    const observer = new ResizeObserver(schedule)
    observer.observe(target)
    observer.observe(document.body)
    window.addEventListener("scroll", schedule, { passive: true, capture: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("scroll", schedule, { capture: true })
      window.removeEventListener("resize", schedule)
    }
  }, [target])

  useEffect(() => scrollToTarget(target), [target])

  return (
    <Box
      ref={ringRef}
      data-tour-ring
      position="absolute"
      top="0"
      left="0"
      rounded="xl"
      borderWidth="2px"
      borderColor="accent.400"
      boxShadow="0 0 0 200vmax {colors.brand.900/55}"
    />
  )
}

interface TourSpotlightProps {
  // Null shows the plain backdrop, without a ring.
  target: HTMLElement | null
}

export function TourSpotlight({ target }: TourSpotlightProps) {
  return (
    <Portal>
      <Box
        position="fixed"
        inset="0"
        overflow="hidden"
        zIndex="overlay"
        pointerEvents="none"
        aria-hidden="true"
        bg={target ? undefined : "brand.900/55"}
        _print={{ display: "none" }}
      >
        {target && <TourRing target={target} />}
      </Box>
    </Portal>
  )
}
