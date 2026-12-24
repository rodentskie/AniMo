import { Badge, Box, Button, Card, Flex, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import { LuCircleCheck, LuRefreshCw, LuTriangleAlert } from "react-icons/lu"
import { adfInterpretation, adfStatus, adfSubtitle, adfTiles, type AdfTile } from "@/lib/adf-text"
import { ADF_MAX_D, type AdfResult } from "@/types/stationarity"

interface AdfResultCardProps {
  result: AdfResult
  isPending: boolean
  onRetest: (d: number) => void
}

function Tile({ tile }: { tile: AdfTile }) {
  return (
    <Box bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="lg" p="3" minW="0">
      <Text textStyle="xs" color="fg.muted">
        {tile.label}
      </Text>
      <Text fontFamily="mono" fontWeight="semibold" color="fg.heading">
        {tile.value}
      </Text>
    </Box>
  )
}

export function AdfResultCard({ result, isPending, onRetest }: AdfResultCardProps) {
  const status = adfStatus(result)
  const [statistic, pValue, ...critical] = adfTiles(result)
  const canDifference = !result.isStationary && result.d < ADF_MAX_D

  return (
    <Card.Root aria-live="polite">
      <Card.Header>
        <Flex gap="3" justify="space-between" align="start">
          <Card.Title>2. ADF Stationarity Test (d = {result.d})</Card.Title>
          <Badge colorPalette={status.colorPalette} variant="solid" flexShrink="0">
            {result.isStationary ? <LuCircleCheck /> : <LuTriangleAlert />}
            {status.label}
          </Badge>
        </Flex>
        <Card.Description>{adfSubtitle(result)}</Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <SimpleGrid columns={2} gap="3">
            <Tile tile={statistic} />
            <Tile tile={pValue} />
          </SimpleGrid>
          <SimpleGrid columns={3} gap="3">
            {critical.map((tile) => (
              <Tile key={tile.label} tile={tile} />
            ))}
          </SimpleGrid>
          <Text textStyle="sm" color="fg.muted">
            {adfInterpretation(result)}
          </Text>
          {canDifference && (
            <Button
              variant="outline"
              colorPalette="brand"
              width="full"
              onClick={() => onRetest(result.d + 1)}
              loading={isPending}
              loadingText="Testing…"
            >
              <LuRefreshCw /> Apply Differencing &amp; Retest
            </Button>
          )}
          {!result.isStationary && !canDifference && (
            <Text textStyle="sm" color="fg.warning">
              Still non-stationary at d = {ADF_MAX_D}. Consider a shorter year range or check the data for breaks.
            </Text>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
