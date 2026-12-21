import { Badge, Card, Circle, HStack, Stack, Text } from "@chakra-ui/react"
import { LuLeaf } from "react-icons/lu"
import type { ProductionOutlook } from "@/generated/prisma/enums"
import { formatMt, formatPercentVsHistorical, OUTLOOK_TEXT, percentVsHistorical } from "@/lib/outlook-text"

interface ProductionOutlookCardProps {
  outlook: ProductionOutlook
  forecastAvg: number
  historicalAvg: number
}

export function ProductionOutlookCard({ outlook, forecastAvg, historicalAvg }: ProductionOutlookCardProps) {
  const text = OUTLOOK_TEXT[outlook]
  const percent = percentVsHistorical(forecastAvg, historicalAvg)

  return (
    <Card.Root colorPalette={text.colorPalette} minW="0">
      <Card.Body>
        <HStack align="start" gap="4">
          <Circle size="10" bg="colorPalette.subtle" color="colorPalette.fg" flexShrink="0">
            <LuLeaf />
          </Circle>
          <Stack gap="2" minW="0">
            <Text fontWeight="semibold">Production Outlook</Text>
            <Badge variant="solid" size="lg" alignSelf="start">
              {text.badge}
            </Badge>
            <Text>{text.outlook}</Text>
            <Text textStyle="sm" fontWeight="medium" color="colorPalette.fg">
              {formatPercentVsHistorical(percent)}
            </Text>
            <Text textStyle="sm" color="fg.muted">
              Estimate avg. {formatMt(forecastAvg)} MT · Historical avg. {formatMt(historicalAvg)} MT
            </Text>
          </Stack>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
