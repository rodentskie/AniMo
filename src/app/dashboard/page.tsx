import { Breadcrumb, Card, Container, EmptyState, Grid, Heading, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { LuSearchX } from "react-icons/lu"
import { HistoricalVsEstimatedChart } from "@/components/charts/HistoricalVsEstimatedChart"
import { IrrigationComparisonChart } from "@/components/charts/IrrigationComparisonChart"
import { LocationComparisonChart } from "@/components/charts/LocationComparisonChart"
import { ProductionTrendChart } from "@/components/charts/ProductionTrendChart"
import { YoyChangeChart } from "@/components/charts/YoyChangeChart"
import { DashboardFilters } from "@/components/dashboard/DashboardFilters"
import { KpiCard } from "@/components/dashboard/KpiCard"
import { AppShell } from "@/components/layout/AppShell"
import { formatMt } from "@/lib/chart-format"
import { computeKpis, filterDashboardRecords, parseDashboardFilters } from "@/lib/dashboard"
import { can, requirePermission } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { prisma } from "@/lib/prisma"
import {
  getYearBounds,
  historicalVsEstimated,
  irrigationComparison,
  locationComparison,
  totalsByYear,
  yoyChanges,
} from "@/lib/visualizations"
import {
  IRRIGATION_FILTER_LABELS,
  type LatestPredictionData,
  type LocationChip,
  type ProductionPoint,
} from "@/types/charts"
import type { DashboardFilterValues, DashboardKpis, SearchParams } from "@/types/dashboard"
import type { Irrigation } from "@/types/production"

export const metadata: Metadata = {
  title: "Dashboard",
}

interface DashboardPageProps {
  searchParams: Promise<SearchParams>
}

const PERCENT_FORMAT = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 })
const COUNT_FORMAT = new Intl.NumberFormat("en-US")

async function getActiveLocations(): Promise<LocationChip[]> {
  const locations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: [{ province: "asc" }, { municipality: "asc" }, { barangay: "asc" }],
    select: { id: true, province: true, municipality: true, barangay: true },
  })
  return locations.map((location) => ({ id: location.id, label: formatLocation(location) }))
}

// The one production_records query: every active record. The year bounds come from it, and the
// filters are applied in memory, so the estimate chart still has the last actual year when it is
// outside the range.
async function getRecords(): Promise<Omit<ProductionPoint, "locationLabel">[]> {
  const records = await prisma.productionRecord.findMany({
    where: { location: { isActive: true } },
    orderBy: [{ year: "asc" }, { irrigation: "asc" }],
    select: { locationId: true, year: true, irrigation: true, production: true },
  })
  return records.map((record) => ({ ...record, production: record.production.toNumber() }))
}

async function getLatestPrediction(locationId: string, irrigation: Irrigation): Promise<LatestPredictionData | null> {
  const prediction = await prisma.prediction.findFirst({
    where: { locationId, irrigation },
    orderBy: { createdAt: "desc" },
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
  if (!prediction) return null
  const { p, d, q, ...rest } = prediction
  return {
    ...rest,
    model: { p, d, q },
    points: prediction.points.map((point) => ({
      year: point.year,
      production: point.production.toNumber(),
      lowerBound: point.lowerBound?.toNumber() ?? null,
      upperBound: point.upperBound?.toNumber() ?? null,
    })),
  }
}

function PageHeader() {
  return (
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
            <Breadcrumb.CurrentLink>Dashboard</Breadcrumb.CurrentLink>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <Stack gap="1">
        <Heading as="h1" size={{ base: "2xl", md: "3xl" }} color="fg.heading">
          Interactive Dashboard
        </Heading>
        <Text color="fg.muted">
          Filter by location, years and irrigation status to see summary figures and production charts.
        </Text>
      </Stack>
    </Stack>
  )
}

function KpiGrid({ kpis, filters }: { kpis: DashboardKpis; filters: DashboardFilterValues }) {
  const range = `${filters.from}–${filters.to}`
  return (
    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="4">
      <KpiCard
        label="Latest Output"
        value={kpis.latest ? formatMt(kpis.latest.production) : "—"}
        caption={kpis.latest ? `Total for ${kpis.latest.year}` : "No data in range"}
      />
      <KpiCard label="Total Production" value={formatMt(kpis.total)} caption={`Sum over ${range}`} />
      <KpiCard
        label="Average Annual"
        value={kpis.averageAnnual === null ? "—" : formatMt(kpis.averageAnnual)}
        caption="Average of the yearly totals"
      />
      <KpiCard
        label="Peak Year"
        value={kpis.peak ? String(kpis.peak.year) : "—"}
        caption={kpis.peak ? formatMt(kpis.peak.production) : "No data in range"}
      />
      <KpiCard
        label="Irrigated Share"
        value={kpis.irrigatedShare === null ? "—" : PERCENT_FORMAT.format(kpis.irrigatedShare)}
        caption={`${formatMt(kpis.irrigated)} irrigated of ${formatMt(kpis.total)}`}
      />
      <KpiCard label="Records" value={COUNT_FORMAT.format(kpis.records)} caption={`Production records in ${range}`} />
    </SimpleGrid>
  )
}

interface ChartsProps {
  records: ProductionPoint[]
  // The selected location's records for every year and status, for the estimate chart.
  series: ProductionPoint[]
  filters: DashboardFilterValues
  locations: LocationChip[]
  prediction: LatestPredictionData | null
  estimateIrrigation: Irrigation
  canEstimate: boolean
}

function DashboardCharts({ records, series, filters, locations, prediction, estimateIrrigation, canEstimate }: ChartsProps) {
  const range = { from: filters.from, to: filters.to }
  const totals = totalsByYear(records, "ALL")
  const selected = locations.find((location) => location.id === filters.locationId)
  const scope = `${selected?.label ?? "All locations"} · ${IRRIGATION_FILTER_LABELS[filters.irrigation]} · ${filters.from}–${filters.to}`
  const withData = locations.filter((location) => records.some((record) => record.locationId === location.id))

  return (
    <Stack gap="6">
      <ProductionTrendChart number={1} subtitle={`Year (x) vs. total production in MT (y) · ${scope}`} data={totals} />
      <Grid templateColumns={{ base: "1fr", lg: "repeat(2, minmax(0, 1fr))" }} gap="6">
        <IrrigationComparisonChart
          number={2}
          subtitle={`Irrigated vs. Non-irrigated, summed · ${scope}`}
          data={irrigationComparison(records, filters.irrigation)}
          irrigation={filters.irrigation}
        />
        <YoyChangeChart number={3} subtitle={`Year-over-year change of the total · ${scope}`} data={yoyChanges(totals)} />
      </Grid>
      {selected ? (
        <HistoricalVsEstimatedChart
          number={4}
          locationId={selected.id}
          locationLabel={selected.label}
          irrigation={estimateIrrigation}
          prediction={prediction}
          data={prediction ? historicalVsEstimated(totalsByYear(series, estimateIrrigation), prediction, range) : []}
          canEstimate={canEstimate}
        />
      ) : (
        <LocationComparisonChart
          number={4}
          subtitle={`Production per location in MT · ${scope}`}
          locations={withData}
          data={locationComparison(records, "ALL", withData.map((location) => location.id))}
        />
      )}
    </Stack>
  )
}

function MessageCard({ title, description }: { title: string; description: string }) {
  return (
    <Card.Root>
      <Card.Body>
        <EmptyState.Root size="sm">
          <EmptyState.Content>
            <EmptyState.Indicator color="brand.fg">
              <LuSearchX />
            </EmptyState.Indicator>
            <Stack gap="1" textAlign="center">
              <EmptyState.Title>{title}</EmptyState.Title>
              <EmptyState.Description>{description}</EmptyState.Description>
            </Stack>
          </EmptyState.Content>
        </EmptyState.Root>
      </Card.Body>
    </Card.Root>
  )
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await requirePermission("dashboard:Read")
  const [params, locations, rows] = await Promise.all([searchParams, getActiveLocations(), getRecords()])
  const labels = new Map(locations.map((location) => [location.id, location.label]))
  const allRecords = rows.map((row) => ({ ...row, locationLabel: labels.get(row.locationId) ?? "" }))
  const bounds = getYearBounds(allRecords)

  let content
  if (!bounds) {
    content = (
      <MessageCard title="No production data yet" description="Add production records for an active location to see the dashboard." />
    )
  } else {
    const filters = parseDashboardFilters(params, bounds, locations.map((location) => location.id))
    // "All" is never modelled, so the estimate chart falls back to irrigated.
    const estimateIrrigation: Irrigation = filters.irrigation === "ALL" ? "IRRIGATED" : filters.irrigation
    const records = filterDashboardRecords(allRecords, filters)
    const series = allRecords.filter((record) => record.locationId === filters.locationId)
    const prediction = filters.locationId ? await getLatestPrediction(filters.locationId, estimateIrrigation) : null

    content = (
      <>
        <DashboardFilters key={JSON.stringify(filters)} locations={locations} bounds={bounds} initial={filters} />
        {records.length === 0 ? (
          <MessageCard title="No matching records" description="No production records match these filters. Try a wider year range or another location." />
        ) : (
          <>
            <KpiGrid kpis={computeKpis(records)} filters={filters} />
            <DashboardCharts
              records={records}
              series={series}
              filters={filters}
              locations={locations}
              prediction={prediction}
              estimateIrrigation={estimateIrrigation}
              canEstimate={can(user, "prediction:Read")}
            />
          </>
        )}
      </>
    )
  }

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader />
          {content}
        </Stack>
      </Container>
    </AppShell>
  )
}
