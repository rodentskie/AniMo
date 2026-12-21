"use client"

import { IconButton, Portal, Tooltip } from "@chakra-ui/react"
import { useEffect, useRef, useState } from "react"
import { LuCircleHelp } from "react-icons/lu"

interface InfoTipProps {
  label: string
  content: string
}

// Opens on hover and keyboard focus like a tooltip, and on tap/click, which tooltips ignore on touch screens.
export function InfoTip({ label, content }: InfoTipProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // A tap elsewhere closes it, since touch screens have no pointer leave.
  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (!triggerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open])

  return (
    <Tooltip.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      closeOnClick={false}
      closeOnPointerDown={false}
      openDelay={150}
    >
      <Tooltip.Trigger asChild>
        <IconButton
          ref={triggerRef}
          aria-label={`About ${label}`}
          variant="ghost"
          size="2xs"
          rounded="full"
          color="fg.muted"
          onClick={() => setOpen(true)}
        >
          <LuCircleHelp />
        </IconButton>
      </Tooltip.Trigger>
      <Portal>
        <Tooltip.Positioner>
          <Tooltip.Content maxW="64">
            <Tooltip.Arrow>
              <Tooltip.ArrowTip />
            </Tooltip.Arrow>
            {content}
          </Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  )
}
