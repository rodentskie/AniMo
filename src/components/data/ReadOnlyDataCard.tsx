"use client"

import { Card, HStack, Stack, Text } from "@chakra-ui/react"
import type { ReactNode } from "react"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { useLocationParam } from "@/hooks/use-location-param"

interface ReadOnlyDataCardProps {
  locations: LocationOption[]
  selectedLocationId: string
  headerAction?: ReactNode
}

export function ReadOnlyDataCard({ locations, selectedLocationId, headerAction }: ReadOnlyDataCardProps) {
  const selectLocation = useLocationParam()

  return (
    <Card.Root>
      <Card.Header>
        <HStack justify="space-between" gap="2" wrap="wrap">
          <Card.Title>Historical Data</Card.Title>
          {headerAction}
        </HStack>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <LocationSelect options={locations} value={selectedLocationId} onChange={selectLocation} />
          <Text color="fg.muted" textStyle="sm">
            You can view production records, but you don&apos;t have permission to add them.
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
