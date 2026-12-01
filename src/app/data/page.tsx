import { Card, Container, Grid, Heading, Link, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { HistoricalDataForm } from "@/components/data/HistoricalDataForm"
import { HistoricalProductionChart } from "@/components/data/HistoricalProductionChart"
import type { LocationOption } from "@/components/data/LocationSelect"
import { ProductionRecordsTable } from "@/components/data/ProductionRecordsTable"
import { ReadOnlyDataCard } from "@/components/data/ReadOnlyDataCard"
import { AppShell } from "@/components/layout/AppShell"
import { can, requirePermission } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { prisma } from "@/lib/prisma"
import type { ProductionChartPoint, ProductionRecordRow } from "@/types/production"

export const metadata: Metadata = {
  title: "Data",
}

interface DataPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function getLocationOptions(): Promise<LocationOption[]> {
  const locations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: [{ province: "asc" }, { municipality: "asc" }, { barangay: "asc" }],
    select: { id: true, province: true, municipality: true, barangay: true },
  })
  return locations.map((location) => ({ value: location.id, label: formatLocation(location) }))
}

async function getRecords(locationId: string): Promise<ProductionRecordRow[]> {
  const records = await prisma.productionRecord.findMany({
    where: { locationId },
    orderBy: [{ year: "desc" }, { irrigation: "asc" }],
    select: { id: true, year: true, irrigation: true, production: true },
  })
  return records.map((record) => ({ ...record, production: record.production.toFixed(2) }))
}

// One row per year, oldest first; a missing series stays null so the chart shows a gap.
function toChartData(records: ProductionRecordRow[]): ProductionChartPoint[] {
  const byYear = new Map<number, ProductionChartPoint>()
  for (const record of records) {
    const point = byYear.get(record.year) ?? { year: record.year, irrigated: null, nonIrrigated: null }
    const key = record.irrigation === "IRRIGATED" ? "irrigated" : "nonIrrigated"
    point[key] = Number(record.production)
    byYear.set(record.year, point)
  }
  return [...byYear.values()].sort((a, b) => a.year - b.year)
}

function NoLocationsCard({ canAddLocation }: { canAddLocation: boolean }) {
  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="1">
          <Text fontWeight="semibold">Add a location first</Text>
          <Text color="fg.muted" textStyle="sm">
            Production data is recorded per province.{" "}
            {canAddLocation && (
              <Link asChild colorPalette="green">
                <NextLink href="/settings/locations">Manage locations</NextLink>
              </Link>
            )}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}

export default async function DataPage({ searchParams }: DataPageProps) {
  const user = await requirePermission("dataset:Read")
  const { location } = await searchParams
  const locations = await getLocationOptions()
  const selected = locations.find((option) => option.value === location) ?? locations[0]
  const records = selected ? await getRecords(selected.value) : []
  const canCreate = can(user, "dataset:Create")
  // Edit fills the form, so it needs the form (Create) as well as Update.
  const permissions = { canUpdate: canCreate && can(user, "dataset:Update"), canDelete: can(user, "dataset:Delete") }

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <Heading as="h1" size="2xl">
            Data
          </Heading>
          <Grid templateColumns={{ base: "1fr", lg: "minmax(0, 28rem) 1fr" }} gap="6">
            <Stack gap="6">
              {!selected ? (
                <NoLocationsCard canAddLocation={can(user, "location:Create")} />
              ) : (
                <>
                  {canCreate ? (
                    <HistoricalDataForm locations={locations} selectedLocationId={selected.value} />
                  ) : (
                    <ReadOnlyDataCard locations={locations} selectedLocationId={selected.value} />
                  )}
                  <ProductionRecordsTable locationName={selected.label} records={records} {...permissions} />
                </>
              )}
            </Stack>
            {selected && <HistoricalProductionChart locationName={selected.label} data={toChartData(records)} />}
          </Grid>
        </Stack>
      </Container>
    </AppShell>
  )
}
