"use client"

import { Box, Card, chakra, Flex, Heading, Text } from "@chakra-ui/react"
import { formatLocation } from "@/lib/location"
import { layoutLabels, type LabelSide } from "@/lib/geo/label-layout"
import { MAP_HEIGHT, MAP_WIDTH, PHILIPPINES_PATH, projectToMap, type MapPoint } from "@/lib/geo/philippines"
import type { LocationSummary } from "@/types/location-summary"

const THOUSAND = 1000
const TONS_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })

// Where the selected label sits relative to its dot, in percent of the map.
const CALLOUT_OFFSET_Y = 9
const CALLOUT_X_RANGE = { min: 25, max: 75 } as const

interface MapMarker extends MapPoint {
  location: LocationSummary
}

function formatLatest({ latestTotal, latestYear }: LocationSummary): string {
  if (latestTotal === null) return "No data yet"
  const total =
    latestTotal >= THOUSAND ? `${TONS_FORMAT.format(latestTotal / THOUSAND)}k` : TONS_FORMAT.format(latestTotal)
  return `${total} MT (${latestYear})`
}

const shortName = (location: LocationSummary) => location.barangay ?? location.municipality ?? location.province

function calloutPosition({ x, y }: MapPoint): MapPoint {
  return {
    x: Math.min(Math.max(x, CALLOUT_X_RANGE.min), CALLOUT_X_RANGE.max),
    y: y > CALLOUT_OFFSET_Y * 1.5 ? y - CALLOUT_OFFSET_Y : y + CALLOUT_OFFSET_Y,
  }
}

interface MarkerButtonProps {
  marker: MapMarker
  isSelected: boolean
  labelSide?: LabelSide
  onSelect: () => void
}

function MarkerButton({ marker, isSelected, labelSide, onSelect }: MarkerButtonProps) {
  const { location, x, y } = marker
  const size = isSelected ? "4" : "3"
  return (
    <chakra.button
      type="button"
      aria-pressed={isSelected}
      aria-label={`${formatLocation(location)}, ${formatLatest(location)}`}
      title={formatLocation(location)}
      onClick={onSelect}
      position="absolute"
      left={`${x}%`}
      top={`${y}%`}
      transform="translate(-50%, -50%)"
      boxSize="6"
      display="grid"
      placeItems="center"
      rounded="full"
      cursor="pointer"
      focusVisibleRing="outside"
      zIndex={isSelected ? 2 : 1}
    >
      <Box
        boxSize={size}
        rounded="full"
        bg={isSelected ? "accent.solid" : "brand.solid"}
        borderWidth="2px"
        borderColor="bg.surface"
        shadow="sm"
      />
      {labelSide && (
        <Text
          as="span"
          position="absolute"
          top="50%"
          transform="translateY(-50%)"
          {...(labelSide === "right" ? { left: "5" } : { right: "5" })}
          px="1.5"
          rounded="sm"
          bg="bg.surface"
          color="fg.heading"
          borderWidth="1px"
          borderColor="border.subtle"
          shadow="xs"
          fontSize="xs"
          fontWeight="medium"
          whiteSpace="nowrap"
        >
          {shortName(location)}
        </Text>
      )}
    </chakra.button>
  )
}

function SelectedCallout({ marker }: { marker: MapMarker }) {
  const label = calloutPosition(marker)
  return (
    <Box
      position="absolute"
      left={`${label.x}%`}
      top={`${label.y}%`}
      transform="translate(-50%, -50%)"
      w="max-content"
      maxW="60%"
      px="2.5"
      py="1"
      rounded="md"
      bg="brand.900"
      color="white"
      borderWidth="1px"
      borderColor="brand.700"
      shadow="md"
      fontSize="xs"
      textAlign="center"
      pointerEvents="none"
      zIndex="3"
      aria-hidden
    >
      <Text as="span" fontWeight="semibold">
        {formatLocation(marker.location)}
      </Text>
      {" · "}
      <Text as="span" fontFamily="mono" whiteSpace="nowrap">
        {formatLatest(marker.location)}
      </Text>
    </Box>
  )
}

function MapOutline({ selected }: { selected?: MapMarker }) {
  const label = selected && calloutPosition(selected)
  return (
    <chakra.svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} w="full" h="full" display="block" aria-hidden>
      <chakra.path d={PHILIPPINES_PATH} fill="brand.muted" stroke="brand.emphasized" strokeWidth="1" />
      {selected && label && (
        <chakra.line
          x1={(selected.x / 100) * MAP_WIDTH}
          y1={(selected.y / 100) * MAP_HEIGHT}
          x2={(label.x / 100) * MAP_WIDTH}
          y2={(label.y / 100) * MAP_HEIGHT}
          stroke="fg.heading"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      )}
    </chakra.svg>
  )
}

interface LocationMapProps {
  locations: LocationSummary[]
  selectedId: string
  onSelect: (locationId: string) => void
}

export function LocationMap({ locations, selectedId, onSelect }: LocationMapProps) {
  const markers = locations.flatMap((location): MapMarker[] =>
    location.latitude === null || location.longitude === null
      ? []
      : [{ location, ...projectToMap(location.latitude, location.longitude) }],
  )
  const selected = markers.find(({ location }) => location.id === selectedId)
  const labelSides = layoutLabels(
    markers
      .filter((marker) => marker !== selected)
      .map(({ location, x, y }) => ({ id: location.id, text: shortName(location), x, y })),
    selected && { dot: selected, callout: calloutPosition(selected) },
  )
  const unmapped = locations.filter(({ latitude, longitude }) => latitude === null || longitude === null)

  return (
    <Card.Root variant="elevated" size="sm">
      <Card.Body gap="4">
        <Flex justify="space-between" align="baseline" gap="2" wrap="wrap">
          <Heading as="h3" fontSize="md" color="fg.heading">
            Interactive Location Map · Philippines
          </Heading>
          <Text fontSize="sm" fontWeight="semibold" color="brand.fg">
            Click marker to inspect
          </Text>
        </Flex>
        <Box bg="bg.subtle" rounded="lg" p="4">
          <Box position="relative" w="full" maxW="sm" mx="auto" aspectRatio={MAP_WIDTH / MAP_HEIGHT}>
            <MapOutline selected={selected} />
            {markers.map((marker) => (
              <MarkerButton
                key={marker.location.id}
                marker={marker}
                isSelected={marker === selected}
                labelSide={labelSides.get(marker.location.id)}
                onSelect={() => onSelect(marker.location.id)}
              />
            ))}
            {selected && <SelectedCallout marker={selected} />}
          </Box>
        </Box>
        {unmapped.length > 0 && (
          <Text fontSize="sm" color="fg.muted">
            Not on map: {unmapped.map(formatLocation).join("; ")}
          </Text>
        )}
      </Card.Body>
    </Card.Root>
  )
}
