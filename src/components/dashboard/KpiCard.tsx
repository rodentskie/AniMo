import { Card, Stack, Text } from "@chakra-ui/react"

interface KpiCardProps {
  label: string
  value: string
  caption: string
}

export function KpiCard({ label, value, caption }: KpiCardProps) {
  return (
    <Card.Root minW="0">
      <Card.Body>
        <Stack gap="1">
          <Text textStyle="sm" color="fg.muted">
            {label}
          </Text>
          <Text fontFamily="mono" fontWeight="semibold" fontSize={{ base: "xl", md: "2xl" }} color="fg.heading" truncate>
            {value}
          </Text>
          <Text textStyle="xs" color="fg.muted">
            {caption}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
