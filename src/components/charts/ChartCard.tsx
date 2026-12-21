import { Box, Card, Flex, Stack, Text } from "@chakra-ui/react"
import type { ReactNode, Ref } from "react"

interface ChartCardProps {
  number?: number
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  // The chart body; PNG export reads the chart SVG from here.
  bodyRef?: Ref<HTMLDivElement>
  children: ReactNode
}

export function ChartCard({ number, title, subtitle, actions, bodyRef, children }: ChartCardProps) {
  return (
    <Card.Root minW="0">
      <Card.Header>
        <Flex gap="3" justify="space-between" align={{ base: "stretch", md: "flex-start" }} direction={{ base: "column", md: "row" }}>
          <Stack gap="1" minW="0">
            <Card.Title>{number === undefined ? title : `${number}. ${title}`}</Card.Title>
            {subtitle && <Card.Description>{subtitle}</Card.Description>}
          </Stack>
          {actions && (
            <Flex gap="2" wrap="wrap" align="center" flexShrink="0">
              {actions}
            </Flex>
          )}
        </Flex>
      </Card.Header>
      <Card.Body>
        <Box ref={bodyRef} bg="bg.surface" minW="0">
          {children}
        </Box>
      </Card.Body>
    </Card.Root>
  )
}

export function EmptyChart({ message = "No data for the selected filters." }: { message?: string }) {
  return (
    <Text color="fg.muted" textStyle="sm" py="10" textAlign="center">
      {message}
    </Text>
  )
}
