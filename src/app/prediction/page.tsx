import { Card, Container, Grid, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import type { LocationOption } from "@/components/data/LocationSelect"
import { AppShell } from "@/components/layout/AppShell"
import { ForecastChart } from "@/components/prediction/ForecastChart"
import { ForecastTable } from "@/components/prediction/ForecastTable"
import { PlantingDecisionCard } from "@/components/prediction/PlantingDecisionCard"
import { PredictionControls } from "@/components/prediction/PredictionControls"
import { ProductionOutlookCard } from "@/components/prediction/ProductionOutlookCard"
import { loadSeries, validateSeries, type Series } from "@/lib/arima/series"
import { can, requirePermission } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { OUTLOOK_NOTE } from "@/lib/outlook-text"
import { prisma } from "@/lib/prisma"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import {
  CHART_ACTUAL_YEARS,
  type ForecastChartPoint,
  type ForecastPointRow,
} from "@/types/prediction"
import { IRRIGATION_LABELS, irrigationSchema, type Irrigation } from "@/types/production"

export const metadata: Metadata = {
  title: "Prediction",
}

interface PredictionPageProps {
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

async function getActiveModelLabel(): Promise<string | null> {
  const model = await prisma.arimaModel.findFirst({ where: { isActive: true }, select: { name: true, p: true, d: true, q: true } })
  return model ? formatModelLabel(model) : null
}

// Skip the order when the name already is the order, e.g. "ARIMA(2,1,1)".
function formatModelLabel(model: ModelOrder & { name: string }): string {
  const order = formatModelOrder(model)
  const strip = (value: string) => value.replace(/\s/g, "").toLowerCase()
  return strip(model.name) === strip(order) ? order : `${model.name} · ${order}`
}

async function getLatestPrediction(locationId: string, irrigation: Irrigation) {
  const prediction = await prisma.prediction.findFirst({
    where: { locationId, irrigation },
    orderBy: { createdAt: "desc" },
    select: {
      lastActualYear: true,
      createdAt: true,
      outlook: true,
      historicalAvg: true,
      model: { select: { name: true, p: true, d: true, q: true } },
      points: { orderBy: { year: "asc" }, select: { year: true, production: true, lowerBound: true, upperBound: true } },
    },
  })
  if (!prediction) return null

  const points: ForecastPointRow[] = prediction.points.map((point) => ({
    year: point.year,
    production: point.production.toNumber(),
    lowerBound: point.lowerBound?.toNumber() ?? null,
    upperBound: point.upperBound?.toNumber() ?? null,
  }))
  const forecastAvg = points.reduce((sum, point) => sum + point.production, 0) / points.length
  return { ...prediction, historicalAvg: prediction.historicalAvg.toNumber(), forecastAvg, points }
}

// The forecast line and band start at the last actual point, so they join the actual line.
function toChartData(series: Series, lastActualYear: number, points: ForecastPointRow[]): ForecastChartPoint[] {
  const actuals = series.years
    .map((year, i) => ({ year, production: series.values[i] }))
    .filter((point) => point.year <= lastActualYear)
    .slice(-CHART_ACTUAL_YEARS)

  const data: ForecastChartPoint[] = actuals.map(({ year, production }) => ({
    year,
    actual: production,
    forecast: year === lastActualYear ? production : null,
    range: year === lastActualYear ? [production, production] : null,
  }))
  for (const point of points) {
    const range: [number, number] | null =
      point.lowerBound !== null && point.upperBound !== null ? [point.lowerBound, point.upperBound] : null
    data.push({ year: point.year, actual: null, forecast: point.production, range })
  }
  return data
}

function EmptyCard({ title, message }: { title: string; message: string }) {
  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>{title}</Card.Title>
      </Card.Header>
      <Card.Body>
        <Text color="fg.muted">{message}</Text>
      </Card.Body>
    </Card.Root>
  )
}

type LatestPrediction = NonNullable<Awaited<ReturnType<typeof getLatestPrediction>>>

function ForecastCard({ subtitle, prediction, series }: { subtitle: string; prediction: LatestPrediction; series: Series }) {
  const runOn = prediction.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })
  return (
    <Card.Root minW="0">
      <Card.Header>
        <Card.Title>ARIMA Forecast</Card.Title>
        <Card.Description>
          {subtitle} · {formatModelLabel(prediction.model)} · run {runOn}
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="6">
          <ForecastChart data={toChartData(series, prediction.lastActualYear, prediction.points)} />
          <ForecastTable points={prediction.points} />
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}

function OutlookCards({ prediction }: { prediction: LatestPrediction }) {
  return (
    <Stack gap="3">
      <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="6">
        <ProductionOutlookCard
          outlook={prediction.outlook}
          forecastAvg={prediction.forecastAvg}
          historicalAvg={prediction.historicalAvg}
        />
        <PlantingDecisionCard outlook={prediction.outlook} />
      </Grid>
      <Text textStyle="xs" color="fg.muted">
        {OUTLOOK_NOTE}
      </Text>
    </Stack>
  )
}

export default async function PredictionPage({ searchParams }: PredictionPageProps) {
  const user = await requirePermission("prediction:Read")
  const params = await searchParams
  const irrigationParam = irrigationSchema.safeParse(params.irrigation)
  const irrigation: Irrigation = irrigationParam.success ? irrigationParam.data : "IRRIGATED"

  const [locations, modelLabel] = await Promise.all([getLocationOptions(), getActiveModelLabel()])
  const selected = locations.find((option) => option.value === params.location) ?? locations[0]
  const [series, prediction] = selected
    ? await Promise.all([loadSeries(selected.value, irrigation), getLatestPrediction(selected.value, irrigation)])
    : [null, null]
  const validation = series ? validateSeries(series) : null

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <Heading as="h1" size="2xl">
            Prediction
          </Heading>
          {!selected || !series ? (
            <EmptyCard title="No locations yet" message="Add a location and its production data first." />
          ) : (
            <Grid templateColumns={{ base: "1fr", lg: "minmax(0, 24rem) 1fr" }} gap="6">
              <PredictionControls
                locations={locations}
                selectedLocationId={selected.value}
                irrigation={irrigation}
                modelLabel={modelLabel}
                seriesError={validation && !validation.ok ? validation.reason : null}
                canRun={can(user, "prediction:Run")}
              />
              {prediction ? (
                <Stack gap="6" minW="0" alignSelf="start">
                  <ForecastCard
                    subtitle={`${selected.label} · ${IRRIGATION_LABELS[irrigation]}`}
                    prediction={prediction}
                    series={series}
                  />
                  <OutlookCards prediction={prediction} />
                </Stack>
              ) : (
                <EmptyCard
                  title="ARIMA Forecast"
                  message="No prediction yet for this location and irrigation status. Click Run ARIMA to create one."
                />
              )}
            </Grid>
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
