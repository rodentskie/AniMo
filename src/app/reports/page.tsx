import { Button, Card, Container, EmptyState, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import NextLink from "next/link"
import { LuChartSpline } from "react-icons/lu"
import { AppShell } from "@/components/layout/AppShell"
import { ReportBody, type ReportEvaluation, type ReportPrediction } from "@/components/reports/ReportBody"
import { ReportHeader } from "@/components/reports/ReportHeader"
import type { ReportStationarity } from "@/components/reports/StationarityDiagnostics"
import { AdfError, suggestDifferencing } from "@/lib/arima/adf"
import { loadSeries, type Series } from "@/lib/arima/series"
import { can, requirePermission } from "@/lib/guards"
import { getLocationOptions } from "@/lib/page-options"
import { prisma } from "@/lib/prisma"
import { parseCoefficients } from "@/lib/fitted-params"
import { buildReportCsv, formatDatasetSummary } from "@/lib/report"
import { toEvaluationPointRows } from "@/lib/residuals"
import { historicalVsEstimated } from "@/lib/visualizations"
import { SERIES_LABELS, type SeriesIrrigation } from "@/types/production"
import { reportParamsSchema } from "@/types/report"

export const metadata: Metadata = {
  title: "Report Generator",
}

interface ReportsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const GENERATED_AT_FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
})

async function getLatestPrediction(locationId: string, irrigation: SeriesIrrigation) {
  const prediction = await prisma.prediction.findFirst({
    where: { locationId, irrigation },
    orderBy: { createdAt: "desc" },
    select: {
      modelId: true,
      firstActualYear: true,
      lastActualYear: true,
      outlook: true,
      historicalAvg: true,
      createdAt: true,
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
      points: { orderBy: { year: "asc" }, select: { year: true, production: true, lowerBound: true, upperBound: true } },
    },
  })
  if (!prediction) return null

  const points = prediction.points.map((point) => ({
    year: point.year,
    production: point.production.toNumber(),
    lowerBound: point.lowerBound?.toNumber() ?? null,
    upperBound: point.upperBound?.toNumber() ?? null,
  }))
  const forecastAvg = points.reduce((sum, point) => sum + point.production, 0) / (points.length || 1)
  const { modelId, firstActualYear, lastActualYear, outlook, p, d, q, selection, sigma2, logLik, aic, aicc, candidatesTried } =
    prediction
  const report: ReportPrediction = {
    model: { p, d, q },
    fit: { coefficients: parseCoefficients(prediction.coefficients), sigma2, logLik, aic, aicc, selection, candidatesTried },
    lastActualYear,
    outlook,
    historicalAvg: prediction.historicalAvg.toNumber(),
    forecastAvg,
    points,
  }
  return { modelId, firstActualYear, runEvaluation: runHoldout(prediction), report }
}

interface RunHoldout {
  firstActualYear: number | null
  lastActualYear: number
  createdAt: Date
  testSize: number | null
  mae: number | null
  rmse: number | null
  mape: number | null
}

// The holdout metrics saved with the run, for runs that didn't use a saved model. These runs keep no holdout points.
function runHoldout({ firstActualYear, lastActualYear, createdAt, testSize, mae, rmse, mape }: RunHoldout): ReportEvaluation | null {
  if (firstActualYear === null || testSize === null || mae === null || rmse === null || mape === null) return null
  return { trainFrom: firstActualYear, trainTo: lastActualYear - testSize, testSize, mae, rmse, mape, evaluatedAt: createdAt, points: [] }
}

// Evaluated with the model the estimate used, so the metrics describe the reported numbers.
// Automatic and Manual runs have no saved model; the report shows their own holdout metrics instead.
async function getLatestEvaluation(
  modelId: string,
  locationId: string,
  irrigation: SeriesIrrigation,
): Promise<ReportEvaluation | null> {
  const evaluation = await prisma.modelEvaluation.findFirst({
    where: { modelId, locationId, irrigation },
    orderBy: { evaluatedAt: "desc" },
    select: {
      trainFrom: true,
      trainTo: true,
      testSize: true,
      mae: true,
      rmse: true,
      mape: true,
      evaluatedAt: true,
      points: { orderBy: { year: "asc" }, select: { year: true, actual: true, predicted: true } },
    },
  })
  return evaluation && { ...evaluation, points: toEvaluationPointRows(evaluation.points) }
}

// The years the estimate was fitted on: from `firstActualYear`, or the series start for rows saved before year ranges.
function fittedSeries(series: Series, firstActualYear: number | null, lastActualYear: number): Series {
  const from = firstActualYear ?? series.years[0] ?? lastActualYear
  const indexes = series.years.flatMap((year, i) => (year >= from && year <= lastActualYear ? [i] : []))
  return { years: indexes.map((i) => series.years[i]), values: indexes.map((i) => series.values[i]) }
}

// The fitted history, then the saved estimate (same builder as the dashboard chart).
function toChartData(locationId: string, irrigation: SeriesIrrigation, fitted: Series, prediction: ReportPrediction) {
  const actuals = fitted.years.map((year, i) => ({ year, production: fitted.values[i] }))
  const range = { from: fitted.years[0] ?? prediction.lastActualYear, to: prediction.lastActualYear }
  return historicalVsEstimated(actuals, { locationId, irrigation, ...prediction }, range)
}

// ADF results for the fitted years; a series too short or flat for the test gets its reason instead.
function getStationarity(fitted: Series): ReportStationarity {
  try {
    return { suggestion: suggestDifferencing(fitted.values) }
  } catch (error) {
    if (error instanceof AdfError) return { error: error.message }
    throw error
  }
}

function MessageCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card.Root>
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator color="brand.fg">
            <LuChartSpline />
          </EmptyState.Indicator>
          <Stack gap="1" textAlign="center" align="center">
            <EmptyState.Title>{title}</EmptyState.Title>
            {children}
          </Stack>
        </EmptyState.Content>
      </EmptyState.Root>
    </Card.Root>
  )
}

function NoEstimate({ locationId, irrigation, subtitle }: { locationId: string; irrigation: SeriesIrrigation; subtitle: string }) {
  const href = `/prediction?${new URLSearchParams({ location: locationId, irrigation }).toString()}`
  return (
    <MessageCard title="Run an estimation first">
      <EmptyState.Description>No estimation yet for {subtitle}.</EmptyState.Description>
      <Button asChild mt="3" colorPalette="brand">
        <NextLink href={href}>Go to Estimation</NextLink>
      </Button>
    </MessageCard>
  )
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const user = await requirePermission("prediction:Read")
  const { locationId, irrigation } = reportParamsSchema.parse(await searchParams)

  const locations = await getLocationOptions()
  const selected = locations.find((option) => option.value === locationId) ?? locations[0]
  const [series, prediction] = selected
    ? await Promise.all([loadSeries(selected.value, irrigation), getLatestPrediction(selected.value, irrigation)])
    : [null, null]
  // Metrics follow the Evaluation page's permission, not only the report's.
  const canViewEvaluation = can(user, "evaluation:Read")
  const evaluation =
    selected && prediction && canViewEvaluation
      ? prediction.modelId
        ? await getLatestEvaluation(prediction.modelId, selected.value, irrigation)
        : prediction.runEvaluation
      : null
  const fitted = series && prediction ? fittedSeries(series, prediction.firstActualYear, prediction.report.lastActualYear) : null
  const csv = selected && fitted && prediction ? buildReportCsv(selected.label, irrigation, fitted, prediction.report.points) : null

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }} _print={{ maxW: "none", p: "0" }}>
        <Stack gap="6">
          <ReportHeader locations={locations} selectedLocationId={selected?.value ?? null} irrigation={irrigation} csv={csv} />
          {!selected || !series ? (
            <MessageCard title="No locations yet">
              <Text textStyle="sm" color="fg.muted">
                Add a location and its production data first.
              </Text>
            </MessageCard>
          ) : !prediction || !fitted ? (
            <NoEstimate
              locationId={selected.value}
              irrigation={irrigation}
              subtitle={`${selected.label} · ${SERIES_LABELS[irrigation]}`}
            />
          ) : (
            <ReportBody
              generatedAt={GENERATED_AT_FORMAT.format(new Date())}
              locationLabel={selected.label}
              irrigationLabel={SERIES_LABELS[irrigation]}
              datasetSummary={formatDatasetSummary(fitted)}
              prediction={prediction.report}
              evaluation={evaluation}
              canViewEvaluation={canViewEvaluation}
              chartData={toChartData(selected.value, irrigation, fitted, prediction.report)}
              stationarity={getStationarity(fitted)}
            />
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
