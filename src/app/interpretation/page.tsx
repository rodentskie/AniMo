import { Button, Card, Container, EmptyState, Grid, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { LuChartSpline } from "react-icons/lu"
import { PageHeader } from "@/components/content/PageHeader"
import { InterpretationCard, type InterpretationSeries } from "@/components/interpretation/InterpretationCard"
import { AppShell } from "@/components/layout/AppShell"
import { requirePermission } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { OUTLOOK_NOTE } from "@/lib/outlook-text"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = {
  title: "Results & Interpretation",
}

// First recorded year per location + status, for predictions saved before `firstActualYear` existed.
// Those rows are never COMBINED, so the per-status records are enough.
async function getSeriesStarts(): Promise<Map<string, number>> {
  const starts = await prisma.productionRecord.groupBy({ by: ["locationId", "irrigation"], _min: { year: true } })
  return new Map(
    starts.flatMap((start) => (start._min.year === null ? [] : [[`${start.locationId}:${start.irrigation}`, start._min.year]])),
  )
}

// The latest prediction per (active location, irrigation), in one query.
async function getLatestPredictions(): Promise<InterpretationSeries[]> {
  const predictions = await prisma.prediction.findMany({
    where: { location: { isActive: true } },
    distinct: ["locationId", "irrigation"],
    orderBy: [{ locationId: "asc" }, { irrigation: "asc" }, { createdAt: "desc" }],
    select: {
      locationId: true,
      irrigation: true,
      createdAt: true,
      outlook: true,
      firstActualYear: true,
      lastActualYear: true,
      location: { select: { province: true, municipality: true, barangay: true } },
      p: true,
      d: true,
      q: true,
      points: { orderBy: { year: "asc" }, select: { year: true, production: true, lowerBound: true, upperBound: true } },
    },
  })

  const starts = predictions.some((prediction) => prediction.firstActualYear === null) ? await getSeriesStarts() : null

  const series = predictions.map((prediction) => ({
    locationId: prediction.locationId,
    locationLabel: formatLocation(prediction.location),
    irrigation: prediction.irrigation,
    model: { p: prediction.p, d: prediction.d, q: prediction.q },
    createdAt: prediction.createdAt,
    outlook: prediction.outlook,
    firstActualYear:
      prediction.firstActualYear ??
      starts?.get(`${prediction.locationId}:${prediction.irrigation}`) ??
      prediction.lastActualYear,
    lastActualYear: prediction.lastActualYear,
    points: prediction.points.map((point) => ({
      year: point.year,
      production: point.production.toNumber(),
      lowerBound: point.lowerBound?.toNumber() ?? null,
      upperBound: point.upperBound?.toNumber() ?? null,
    })),
  }))
  return series.sort(
    (a, b) => a.locationLabel.localeCompare(b.locationLabel) || a.irrigation.localeCompare(b.irrigation),
  )
}

function NoEstimations() {
  return (
    <Card.Root>
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator color="brand.fg">
            <LuChartSpline />
          </EmptyState.Indicator>
          <Stack gap="1" textAlign="center" align="center">
            <EmptyState.Title>No estimations yet.</EmptyState.Title>
            <EmptyState.Description>Run one in Estimation.</EmptyState.Description>
            <Button asChild mt="3" colorPalette="brand">
              <NextLink href="/prediction">Go to Estimation</NextLink>
            </Button>
          </Stack>
        </EmptyState.Content>
      </EmptyState.Root>
    </Card.Root>
  )
}

export default async function InterpretationPage() {
  const user = await requirePermission("prediction:Read")
  const series = await getLatestPredictions()

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader
            breadcrumb="Results & Interpretation"
            title="Results & Interpretation"
            subtitle="Plain-language ARIMA insights from the latest estimates."
          />
          {series.length === 0 ? (
            <NoEstimations />
          ) : (
            <Stack gap="3">
              <Grid templateColumns={{ base: "1fr", lg: "repeat(2, minmax(0, 1fr))" }} gap="6">
                {series.map((item) => (
                  <InterpretationCard key={`${item.locationId}:${item.irrigation}`} series={item} />
                ))}
              </Grid>
              <Text textStyle="xs" color="fg.muted">
                {OUTLOOK_NOTE}
              </Text>
            </Stack>
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
