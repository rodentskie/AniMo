import { Card, Circle, HStack, Stack, Text } from "@chakra-ui/react"
import { LuCircleCheck } from "react-icons/lu"
import type { ProductionOutlook } from "@/generated/prisma/enums"
import { OUTLOOK_TEXT } from "@/lib/outlook-text"

interface PlantingDecisionCardProps {
  outlook: ProductionOutlook
}

export function PlantingDecisionCard({ outlook }: PlantingDecisionCardProps) {
  const text = OUTLOOK_TEXT[outlook]

  return (
    <Card.Root colorPalette={text.colorPalette} minW="0">
      <Card.Body>
        <HStack align="start" gap="4">
          <Circle size="10" bg="colorPalette.subtle" color="colorPalette.fg" flexShrink="0">
            <LuCircleCheck />
          </Circle>
          <Stack gap="2" minW="0">
            <Text fontWeight="semibold">Planting Decision Support</Text>
            <Text>{text.recommendation}</Text>
          </Stack>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
