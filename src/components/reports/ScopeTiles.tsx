import { Box, SimpleGrid, Text } from "@chakra-ui/react"

export interface ScopeTile {
  label: string
  value: string
}

interface ScopeTilesProps {
  tiles: ScopeTile[]
  columns?: number
}

// Muted label over a monospace value; used for the study scope and the evaluation metrics.
export function ScopeTiles({ tiles, columns = 4 }: ScopeTilesProps) {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, md: columns }} gap="3" _print={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {tiles.map((tile) => (
        <Box key={tile.label} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="lg" p="3" minW="0">
          <Text textStyle="xs" color="fg.muted">
            {tile.label}
          </Text>
          <Text fontFamily="mono" fontWeight="semibold" color="fg.heading" wordBreak="break-word">
            {tile.value}
          </Text>
        </Box>
      ))}
    </SimpleGrid>
  )
}
