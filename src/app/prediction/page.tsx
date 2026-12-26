import { Box, Breadcrumb, Card, Container, EmptyState, Grid, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { LuChartSpline } from "react-icons/lu"
import { AppShell } from "@/components/layout/AppShell"
import { EstimateKpiRow } from "@/components/prediction/EstimateKpiRow"
import { FittedParametersLine } from "@/components/prediction/FittedParametersLine"
import { ForecastChart } from "@/components/prediction/ForecastChart"
import { ForecastTable } from "@/components/prediction/ForecastTable"
import { PlantingDecisionCard } from "@/components/prediction/PlantingDecisionCard"
import { PredictionControls } from "@/components/prediction/PredictionControls"
import { ProductionOutlookCard } from "@/components/prediction/ProductionOutlookCard"
import { loadSeries, type Series } from "@/lib/arima/series"
import { formatOrderWithSelection, parseCoefficients } from "@/lib/fitted-params"
import { can, requirePermission } from "@/lib/guards"
import { interpretationSegments, OUTLOOK_NOTE } from "@/lib/outlook-text"
import { formatModelLabel, getActiveModel, getLocationOptions } from "@/lib/page-options"
import { prisma } from "@/lib/prisma"
import type { ModelOrder } from "@/types/model"
import {
  CHART_ACTUAL_YEARS,
  type ForecastChartPoint,
  type ForecastPointRow,
} from "@/types/prediction"
import { SERIES_LABELS, seriesIrrigationSchema, type SeriesIrrigation } from "@/types/production"

export const metadata: Metadata = {
  title: "Estimation",
}

interface PredictionPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

async function getActiveModelOrder(): Promise<ModelOrder | null> {
  const model = await getActiveModel()
  return model ? { p: model.p, d: model.d, q: model.q } : null
}

async function getLatestPrediction(locationId: string, irrigation: SeriesIrrigation) {
  const prediction = await prisma.prediction.findFirst({
    where: { locationId, irrigation },
    orderBy: { createdAt: "desc" },
    select: {
      firstActualYear: true,
      lastActualYear: true,
      createdAt: true,
      outlook: true,
      historicalAvg: true,
      p: true,
      d: true,
      q: true,
      selection: true,
      coefficients: true,
      sigma2: true,
      logLik: true,
      aic: true,
      aicc: true,
      candidatesTried: true,
      testSize: true,
      mae: true,
      rmse: true,
      mape: true,
      model: { select: { name: true } },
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
  const { p, d, q, selection, sigma2, logLik, aic, aicc, candidatesTried, testSize, mae, rmse, mape } = prediction
  return {
    ...prediction,
    order: { p, d, q },
    fit: { coefficients: parseCoefficients(prediction.coefficients), sigma2, logLik, aic, aicc, selection, candidatesTried },
    metrics: { aicc, testSize, mae, rmse, mape },
    historicalAvg: prediction.historicalAvg.toNumber(),
    forecastAvg,
    points,
  }
}

type LatestPrediction = NonNullable<Awaited<ReturnType<typeof getLatestPrediction>>>

// "Default · ARIMA(1, 1, 1)" for an active-model run, "ARIMA(0, 1, 2) · Automatic" otherwise.
function formatRunLabel({ model, order, fit }: LatestPrediction): string {
  return model ? formatModelLabel({ name: model.name, ...order }) : formatOrderWithSelection(order, fit)
}

interface FittedYears {
  firstActualYear: number | null
  lastActualYear: number
}

// Only the years the model was fitted on (all earlier years for rows saved before year ranges).
// The forecast line and band start at the last actual point, so they join the actual line.
function toChartData(series: Series, fitted: FittedYears, points: ForecastPointRow[]): ForecastChartPoint[] {
  const { firstActualYear, lastActualYear } = fitted
  const actuals = series.years
    .map((year, i) => ({ year, production: series.values[i] }))
    .filter((point) => point.year <= lastActualYear && (firstActualYear === null || point.year >= firstActualYear))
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
            <Breadcrumb.CurrentLink>ARIMA Estimation</Breadcrumb.CurrentLink>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <Stack gap="1">
        <Heading as="h1" size={{ base: "2xl", md: "3xl" }} color="fg.heading">
          ARIMA-Based Estimation
        </Heading>
        <Text color="fg.muted">
          Estimate future rice production from historical records, with a 95% confidence interval.
        </Text>
      </Stack>
    </Stack>
  )
}

function NoLocationsCard() {
  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="1">
          <Text fontWeight="semibold">No locations yet</Text>
          <Text textStyle="sm" color="fg.muted">
            Add a location and its production data first.
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}

function NoEstimateCard({ subtitle }: { subtitle: string }) {
  return (
    <Card.Root>
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator color="brand.fg">
            <LuChartSpline />
          </EmptyState.Indicator>
          <Stack gap="1" textAlign="center">
            <EmptyState.Title>Run an estimation to see results.</EmptyState.Title>
            <EmptyState.Description>No estimation yet for {subtitle}.</EmptyState.Description>
          </Stack>
        </EmptyState.Content>
      </EmptyState.Root>
    </Card.Root>
  )
}

function Interpretation({ prediction }: { prediction: LatestPrediction }) {
  return (
    <Text textStyle="sm" color="fg.muted">
      {interpretationSegments(prediction.order, prediction.points).map((segment, index) =>
        segment.strong ? (
          <Text as="strong" key={index} color="fg" fontWeight="semibold">
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  )
}

function ForecastCard({ subtitle, prediction, series }: { subtitle: string; prediction: LatestPrediction; series: Series }) {
  const runOn = prediction.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })
  return (
    <Card.Root minW="0">
      <Card.Header>
        <Card.Title>ARIMA Production Estimate</Card.Title>
        <Card.Description>
          {subtitle} · {formatRunLabel(prediction)} · run {runOn}
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="5">
          <ForecastChart
            data={toChartData(series, prediction, prediction.points)}
            lastActualYear={prediction.lastActualYear}
            order={prediction.order}
          />
          <FittedParametersLine order={prediction.order} fit={prediction.fit} />
          <Interpretation prediction={prediction} />
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}

function EstimatesTableCard({ prediction }: { prediction: LatestPrediction }) {
  const first = prediction.points[0]?.year
  const last = prediction.points[prediction.points.length - 1]?.year
  return (
    <Card.Root minW="0">
      <Card.Header>
        <Card.Title>
          Estimated Rice Production Table ({first}–{last})
        </Card.Title>
      </Card.Header>
      <Card.Body>
        <ForecastTable points={prediction.points} />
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

function Results({ subtitle, prediction, series }: { subtitle: string; prediction: LatestPrediction | null; series: Series }) {
  if (!prediction) return <NoEstimateCard subtitle={subtitle} />
  return (
    <Stack gap="6" minW="0">
      <EstimateKpiRow metrics={prediction.metrics} />
      <ForecastCard subtitle={subtitle} prediction={prediction} series={series} />
      <EstimatesTableCard prediction={prediction} />
      <OutlookCards prediction={prediction} />
    </Stack>
  )
}

export default async function PredictionPage({ searchParams }: PredictionPageProps) {
  const user = await requirePermission("prediction:Read")
  const params = await searchParams
  const irrigationParam = seriesIrrigationSchema.safeParse(params.irrigation)
  const irrigation: SeriesIrrigation = irrigationParam.success ? irrigationParam.data : "IRRIGATED"

  const [locations, model] = await Promise.all([getLocationOptions(), getActiveModelOrder()])
  const selected = locations.find((option) => option.value === params.location) ?? locations[0]
  const [series, prediction] = selected
    ? await Promise.all([loadSeries(selected.value, irrigation), getLatestPrediction(selected.value, irrigation)])
    : [null, null]

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader />
          {!selected || !series ? (
            <NoLocationsCard />
          ) : (
            <Grid templateColumns={{ base: "1fr", lg: "minmax(0, 1fr) minmax(0, 2fr)" }} gap="6" alignItems="start">
              <PredictionControls
                key={`${selected.value}:${irrigation}`}
                locations={locations}
                selectedLocationId={selected.value}
                irrigation={irrigation}
                model={model}
                seriesYears={{ years: series.years, incompleteYears: series.incompleteYears }}
                dataRange={series.dataRange}
                canRun={can(user, "prediction:Run")}
                canViewModels={can(user, "model:Read")}
              />
              <Box data-tour="estimation-results" minW="0">
                <Results
                  subtitle={`${selected.label} · ${SERIES_LABELS[irrigation]}`}
                  prediction={prediction}
                  series={series}
                />
              </Box>
            </Grid>
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
