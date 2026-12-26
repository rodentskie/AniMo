"use client"

import {
  Box,
  Button,
  Card,
  chakra,
  Container,
  EmptyState,
  Flex,
  Grid,
  Heading,
  HStack,
  Image,
  Link as ChakraLink,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import NextImage from "next/image"
import NextLink from "next/link"
import { useRef, useState } from "react"
import { LuArrowRight, LuMapPin } from "react-icons/lu"
import { LocationMap } from "@/components/home/LocationMap"
import { dashboardHref } from "@/lib/dashboard"
import { DASHBOARD_LINK } from "@/lib/nav"
import type { LocationSummary } from "@/types/location-summary"

// Generic rice-field photos, picked by card position for locations without their own photo.
const LOCATION_IMAGES = ["/images/locations/rice-field-1.jpg", "/images/locations/rice-field-2.jpg", "/images/locations/rice-field-3.jpg"]

const MAX_CARDS = 6

// Matches the `lg` breakpoint, where the map sits beside the cards.
const WIDE_SCREEN_QUERY = "(min-width: 64rem)"

const PRODUCTION_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

const formatTons = (value: number | null) => (value === null ? "—" : `${PRODUCTION_FORMAT.format(value)} MT`)

const subArea = (location: LocationSummary) =>
  [location.municipality, location.barangay].filter(Boolean).join(" · ")

const caption = (location: LocationSummary) => location.region ?? subArea(location)

const withLocation = (href: string, locationId: string) => `${href}?location=${encodeURIComponent(locationId)}`

interface LocationCardProps {
  location: LocationSummary
  fallbackImage: string
  isSelected: boolean
  onSelect: () => void
}

function LocationCard({ location, fallbackImage, isSelected, onSelect }: LocationCardProps) {
  // The photo can fail to load: its file may be missing, or the user may not have location:Read.
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const photoUrl = location.imageUrl === failedUrl ? null : location.imageUrl

  return (
    <chakra.button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      textAlign="start"
      bg="bg.surface"
      rounded="xl"
      overflow="hidden"
      borderWidth="2px"
      borderColor={isSelected ? "brand.border" : "border.subtle"}
      shadow="sm"
      cursor="pointer"
      transition="border-color 0.15s, box-shadow 0.15s"
      _hover={{ borderColor: "brand.border", shadow: "md" }}
      focusVisibleRing="outside"
    >
      <Box position="relative" aspectRatio={3 / 2}>
        <Image asChild alt="" objectFit="cover">
          {/* The optimizer doesn't forward cookies, so it can't fetch uploaded photos from the signed-in-only route. */}
          <NextImage
            src={photoUrl ?? fallbackImage}
            alt=""
            fill
            unoptimized={photoUrl !== null}
            onError={() => setFailedUrl(photoUrl)}
            sizes="(min-width: 48em) 50vw, 100vw"
          />
        </Image>
      </Box>
      <Stack gap="1" p="5">
        <Text fontSize="sm" color="fg.muted" minH="5" lineClamp={1}>
          {caption(location)}
        </Text>
        <Text fontFamily="heading" fontWeight="bold" fontSize="lg" color="fg.heading">
          {location.province}
        </Text>
        <Text fontFamily="mono" fontSize="sm" color="brand.fg">
          {location.latestYear === null ? "No data yet" : `${formatTons(location.latestTotal)} (${location.latestYear})`}
        </Text>
      </Stack>
    </chakra.button>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="1">
      <Text fontSize="sm" color="fg.muted">
        {label}
      </Text>
      <Text fontFamily="mono" fontWeight="semibold" fontSize={{ base: "md", md: "lg" }} color="fg.heading">
        {value}
      </Text>
    </Stack>
  )
}

interface SelectedLocationPanelProps {
  location: LocationSummary
  canEstimate: boolean
}

function SelectedLocationPanel({ location, canEstimate }: SelectedLocationPanelProps) {
  const area = caption(location)
  const openHref = DASHBOARD_LINK ? dashboardHref({ locationId: location.id }) : withLocation("/data", location.id)

  return (
    <Card.Root variant="elevated" mt="8" aria-live="polite">
      <Card.Body gap="6">
        <Stack gap="1">
          <Text fontSize="sm" color="fg.muted">
            Selected Location{area && ` · ${area}`}
          </Text>
          <Heading as="h3" fontSize={{ base: "2xl", md: "3xl" }} color="fg.heading">
            {location.province}
          </Heading>
          {location.description && (
            <Text color="fg.muted" maxW="3xl">
              {location.description}
            </Text>
          )}
        </Stack>

        <SimpleGrid columns={{ base: 2, md: 4 }} gap="6">
          <Stat
            label={location.latestYear === null ? "Latest Output" : `Latest Output (${location.latestYear})`}
            value={formatTons(location.latestTotal)}
          />
          <Stat label="Average Annual" value={formatTons(location.averageAnnual)} />
          <Stat label="Latest Irrigated" value={formatTons(location.latestIrrigated)} />
          <Stat label="Latest Non-irrigated" value={formatTons(location.latestNonIrrigated)} />
        </SimpleGrid>

        <Flex direction={{ base: "column", sm: "row" }} justify="space-between" align={{ base: "start", sm: "center" }} gap="4">
          <HStack gap="3" wrap="wrap">
            <Button asChild variant="solid">
              <NextLink href={openHref}>Open in Dashboard</NextLink>
            </Button>
            {canEstimate && (
              <Button asChild variant="outline">
                <NextLink href={withLocation("/prediction", location.id)}>Run Estimation</NextLink>
              </Button>
            )}
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            Computed from {location.recordCount} production {location.recordCount === 1 ? "record" : "records"}.
          </Text>
        </Flex>
      </Card.Body>
    </Card.Root>
  )
}

interface StudyLocationsProps {
  locations: LocationSummary[]
  // Whether the user can open the Estimation page.
  canEstimate: boolean
}

export function StudyLocations({ locations, canEstimate }: StudyLocationsProps) {
  const [selectedId, setSelectedId] = useState(locations[0]?.id)
  const visible = locations.slice(0, MAX_CARDS)
  // Any location can be selected from the map, not only those with a card.
  const selected = locations.find((location) => location.id === selectedId) ?? locations[0]
  const panelRef = useRef<HTMLDivElement>(null)

  function handleMarkerSelect(locationId: string) {
    setSelectedId(locationId)
    if (window.matchMedia(WIDE_SCREEN_QUERY).matches) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    panelRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" })
  }

  return (
    <Box as="section" py={{ base: "14", md: "20" }} aria-labelledby="study-locations-title">
      <Container data-tour="home-locations" maxW="7xl" px={{ base: "4", md: "8" }}>
        <Flex direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "start", md: "end" }} gap="4" mb="10">
          <Stack gap="2">
            <Text textStyle="eyebrow">Geographic Focus</Text>
            <Heading as="h2" id="study-locations-title" textStyle="sectionTitle">
              Study Locations
            </Heading>
          </Stack>
          <Text color="fg.muted" maxW="md" textAlign={{ base: "start", md: "end" }}>
            Select a location card or map marker to inspect its historical production summary and launch location-specific analysis.
          </Text>
        </Flex>

        {selected ? (
          <>
            <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 26rem" }} gap="6" alignItems="start">
              <Box>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
                  {visible.map((location, index) => (
                    <LocationCard
                      key={location.id}
                      location={location}
                      fallbackImage={LOCATION_IMAGES[index % LOCATION_IMAGES.length]}
                      isSelected={location.id === selected.id}
                      onSelect={() => setSelectedId(location.id)}
                    />
                  ))}
                </SimpleGrid>
                {locations.length > MAX_CARDS && (
                  <ChakraLink asChild mt="4" fontWeight="semibold" color="brand.fg">
                    <NextLink href="/data">
                      View all in Data <LuArrowRight />
                    </NextLink>
                  </ChakraLink>
                )}
              </Box>
              <LocationMap locations={locations} selectedId={selected.id} onSelect={handleMarkerSelect} />
            </Grid>
            <Box ref={panelRef}>
              <SelectedLocationPanel location={selected} canEstimate={canEstimate} />
            </Box>
          </>
        ) : (
          <EmptyState.Root borderWidth="1px" borderColor="border.subtle" rounded="xl" bg="bg.surface">
            <EmptyState.Content>
              <EmptyState.Indicator>
                <LuMapPin />
              </EmptyState.Indicator>
              <EmptyState.Title>No active locations yet</EmptyState.Title>
              <EmptyState.Description>Locations added in Settings → Locations will appear here.</EmptyState.Description>
            </EmptyState.Content>
          </EmptyState.Root>
        )}
      </Container>
    </Box>
  )
}
