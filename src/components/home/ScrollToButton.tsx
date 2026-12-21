"use client"

import { Button, type ButtonProps } from "@chakra-ui/react"

interface ScrollToButtonProps extends Omit<ButtonProps, "onClick"> {
  targetId: string
}

export function ScrollToButton({ targetId, ...props }: ScrollToButtonProps) {
  const handleClick = () => {
    const target = document.getElementById(targetId)
    if (!target) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
    target.focus({ preventScroll: true })
  }

  return <Button type="button" onClick={handleClick} {...props} />
}
