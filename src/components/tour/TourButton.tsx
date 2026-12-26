"use client"

import { Button, type ButtonProps } from "@chakra-ui/react"
import { useOpenTour } from "@/hooks/use-open-tour"

interface TourButtonProps extends Omit<ButtonProps, "onClick"> {
  triggerId: string
}

export function TourButton({ triggerId, ...props }: TourButtonProps) {
  const openTour = useOpenTour()
  return <Button type="button" data-tour-trigger={triggerId} onClick={() => openTour(triggerId)} {...props} />
}
