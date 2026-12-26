import { Box, Button, Container, Grid, Heading, HStack, Image, Stack, Text } from "@chakra-ui/react"
import NextImage from "next/image"
import NextLink from "next/link"
import { LuArrowRight, LuCompass, LuPlay } from "react-icons/lu"
import { MascotGuide } from "@/components/home/MascotGuide"
import { ScrollToButton } from "@/components/home/ScrollToButton"
import { TourButton } from "@/components/tour/TourButton"
import { DASHBOARD_LINK, PIPELINE_SECTION_ID } from "@/lib/nav"

const FALLBACK_LOCATIONS = "the locations your team tracks"

interface HeroProps {
  // Active location names from the database, already formatted as a list.
  locations: string | null
}

export function Hero({ locations }: HeroProps) {
  const exploreHref = DASHBOARD_LINK?.href ?? "/data"

  return (
    <Box as="section" position="relative" overflow="hidden" color="white" aria-labelledby="hero-title">
      <Image asChild alt="" position="absolute" inset="0" w="full" h="full" objectFit="cover">
        <NextImage src="/images/hero.jpg" alt="" fill sizes="100vw" preload />
      </Image>
      {/* A dark overlay in both color modes keeps the white text readable; stronger on the left. */}
      <Box
        position="absolute"
        inset="0"
        bgGradient={{ base: "to-b", lg: "to-r" }}
        gradientFrom="brand.950/95"
        gradientVia="brand.900/80"
        gradientTo={{ base: "brand.900/85", lg: "brand.900/35" }}
      />

      <Container position="relative" maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "14", md: "20", lg: "28" }}>
        <Grid templateColumns={{ base: "1fr", lg: "1fr auto" }} gap={{ base: "10", lg: "12" }} alignItems="end">
          <Stack gap="6" maxW="3xl">
            <Text fontSize="sm" fontWeight="semibold" letterSpacing="wide" color="accent.300">
              AniMo · Philippine Agricultural Time-Series Analytics
            </Text>
            <Heading
              as="h1"
              id="hero-title"
              fontFamily="heading"
              fontWeight="800"
              fontSize={{ base: "4xl", md: "5xl", lg: "6xl" }}
              lineHeight="1.1"
              color="white"
            >
              Understanding Rice Production Through Data and Technology.
            </Heading>
            <Text fontSize={{ base: "lg", md: "xl" }} color="whiteAlpha.900">
              Explore historical rice production trends and discover data-driven estimates through AniMo&apos;s ARIMA
              time-series model.
            </Text>
            <Text fontSize="sm" color="whiteAlpha.800">
              Designed for researchers, students and agricultural planners analysing irrigated and non-irrigated rice
              harvests across {locations ?? FALLBACK_LOCATIONS}.
            </Text>

            <HStack gap="3" wrap="wrap" pt="2">
              <Button asChild colorPalette="accent" variant="solid" size="lg" rounded="full">
                <NextLink href={exploreHref}>
                  Explore Dashboard <LuArrowRight />
                </NextLink>
              </Button>
              <ScrollToButton
                targetId={PIPELINE_SECTION_ID}
                variant="outline"
                size="lg"
                rounded="full"
                bg="transparent"
                color="white"
                borderColor="whiteAlpha.800"
                _hover={{ bg: "whiteAlpha.200" }}
              >
                <LuCompass /> Learn How It Works
              </ScrollToButton>
              <TourButton triggerId="hero" variant="plain" size="lg" color="accent.300" _hover={{ color: "accent.200" }}>
                <LuPlay /> Start 10-Step Guided Tutorial
              </TourButton>
            </HStack>
          </Stack>

          <Box justifySelf={{ base: "start", lg: "end" }} transform={{ base: "scale(0.85)", lg: "none" }} transformOrigin="bottom left">
            <MascotGuide />
          </Box>
        </Grid>
      </Container>
    </Box>
  )
}
