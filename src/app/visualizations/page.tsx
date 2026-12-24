import { Breadcrumb, Card, Container, Flex, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { AppShell } from "@/components/layout/AppShell"
import { ResetChartViewButton } from "@/components/visualizations/ResetChartViewButton"
import { VisualizationsView } from "@/components/visualizations/VisualizationsView"
import { can, requirePermission } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { prisma } from "@/lib/prisma"
import { getYearBounds } from "@/lib/visualizations"
import type { LatestPredictionData, LocationChip, ProductionPoint } from "@/types/charts"

export const metadata: Metadata = {
  title: "Data Visualization",
}

async function getProductionPoints(): Promise<ProductionPoint[]> {
  const records = await prisma.productionRecord.findMany({
    where: { location: { isActive: true } },
    orderBy: [{ year: "asc" }, { irrigation: "asc" }],
    select: {
      locationId: true,
      year: true,
      irrigation: true,
      production: true,
      location: { select: { province: true, municipality: true, barangay: true } },
    },
  })
  return records.map(({ location, production, ...record }) => ({
    ...record,
    locationLabel: formatLocation(location),
    production: production.toNumber(),
  }))
}

// Latest saved prediction per location + irrigation status; nothing is run here.
// Two steps: `distinct` runs in memory without Prisma's nativeDistinct, so only the ids
// are de-duplicated, and points are loaded for the latest predictions alone.
async function getLatestPredictions(): Promise<LatestPredictionData[]> {
  const latest = await prisma.prediction.findMany({
    where: { location: { isActive: true } },
    distinct: ["locationId", "irrigation"],
    orderBy: [{ locationId: "asc" }, { irrigation: "asc" }, { createdAt: "desc" }],
    select: { id: true },
  })
  if (latest.length === 0) return []

  const predictions = await prisma.prediction.findMany({
    where: { id: { in: latest.map((prediction) => prediction.id) } },
    select: {
      locationId: true,
      irrigation: true,
      lastActualYear: true,
      p: true,
      d: true,
      q: true,
      points: { orderBy: { year: "asc" }, select: { year: true, production: true, lowerBound: true, upperBound: true } },
    },
  })
  return predictions.map(({ p, d, q, ...prediction }) => ({
    ...prediction,
    model: { p, d, q },
    points: prediction.points.map((point) => ({
      year: point.year,
      production: point.production.toNumber(),
      lowerBound: point.lowerBound?.toNumber() ?? null,
      upperBound: point.upperBound?.toNumber() ?? null,
    })),
  }))
}

function toLocationChips(records: ProductionPoint[]): LocationChip[] {
  const labels = new Map(records.map((record) => [record.locationId, record.locationLabel]))
  return [...labels.entries()]
    .map(([id, label]) => ({ id, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

function PageHeader() {
  return (
    <Flex gap="4" justify="space-between" align={{ base: "stretch", md: "flex-end" }} direction={{ base: "column", md: "row" }}>
      <Stack gap="3">
        <Breadcrumb.Root size="sm">
          <Breadcrumb.List>
            <Breadcrumb.Item>
              <Breadcrumb.Link asChild>
                <NextLink href="/">Home</NextLink>
              </Breadcrumb.Link>
            </Breadcrumb.Item>
            <Breadcrumb.Separator>/</Breadcrumb.Separator>
            <Breadcrumb.Item>
              <Breadcrumb.CurrentLink>Data Visualization</Breadcrumb.CurrentLink>
            </Breadcrumb.Item>
          </Breadcrumb.List>
        </Breadcrumb.Root>
        <Stack gap="1">
          <Heading as="h1" size={{ base: "2xl", md: "3xl" }} color="fg.heading">
            Interactive Data Visualizations
          </Heading>
          <Text color="fg.muted">
            Hover over data points for exact values, drag chart sliders to zoom, toggle chart formats, and export PNG
            graphics or CSV chart data.
          </Text>
        </Stack>
      </Stack>
      <ResetChartViewButton />
    </Flex>
  )
}

function NoDataCard() {
  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="1">
          <Text fontWeight="semibold">No production data yet</Text>
          <Text textStyle="sm" color="fg.muted">
            Add production records for an active location to see the charts.
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}

export default async function VisualizationsPage() {
  const user = await requirePermission("dashboard:Read")
  const [records, predictions] = await Promise.all([getProductionPoints(), getLatestPredictions()])
  const bounds = getYearBounds(records)

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader />
          {bounds ? (
            <VisualizationsView
              locations={toLocationChips(records)}
              records={records}
              predictions={predictions}
              bounds={bounds}
              canEstimate={can(user, "prediction:Read")}
            />
          ) : (
            <NoDataCard />
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
