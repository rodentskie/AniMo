import { Card, Container, Grid, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import { PageHeader } from "@/components/content/PageHeader"
import { EvaluationControls } from "@/components/evaluation/EvaluationControls"
import { EvaluationTable } from "@/components/evaluation/EvaluationTable"
import { MetricCards } from "@/components/evaluation/MetricCards"
import { UserFeedbackSection } from "@/components/feedback/UserFeedbackSection"
import { AppShell } from "@/components/layout/AppShell"
import { evaluateSeries } from "@/lib/arima/evaluate"
import { loadSeries, MIN_YEARS, validateSeries, type LoadedSeries, type Series } from "@/lib/arima/series"
import { can, requirePermission } from "@/lib/guards"
import { formatModelLabel, getActiveModel, getLocationOptions } from "@/lib/page-options"
import { prisma } from "@/lib/prisma"
import { TEST_SIZE, TEST_SIZE_OPTIONS, type EvaluationPointRow, type TestSize } from "@/types/evaluation"
import type { ModelOrder } from "@/types/model"
import { SERIES_LABELS, seriesIrrigationSchema, type SeriesIrrigation } from "@/types/production"

export const metadata: Metadata = {
  title: "Model Evaluation",
}

interface EvaluationPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function getLatestEvaluation(modelId: string, locationId: string, irrigation: SeriesIrrigation) {
  return prisma.modelEvaluation.findFirst({
    where: { modelId, locationId, irrigation },
    orderBy: { evaluatedAt: "desc" },
    select: { trainFrom: true, trainTo: true, testSize: true, mae: true, rmse: true, mape: true, evaluatedAt: true },
  })
}

type LatestEvaluation = NonNullable<Awaited<ReturnType<typeof getLatestEvaluation>>>

// Points aren't stored, so refit on the same years the saved evaluation used.
// Returns null when the data for those years has changed shape or the model can't fit it.
function recomputePoints(series: Series, order: ModelOrder, evaluation: LatestEvaluation): EvaluationPointRow[] | null {
  const lastYear = evaluation.trainTo + evaluation.testSize
  const indexes = series.years.flatMap((year, i) => (year >= evaluation.trainFrom && year <= lastYear ? [i] : []))
  if (indexes.length !== lastYear - evaluation.trainFrom + 1) return null

  const window: Series = { years: indexes.map((i) => series.years[i]), values: indexes.map((i) => series.values[i]) }
  try {
    return evaluateSeries(window, order, evaluation.testSize).points
  } catch {
    return null
  }
}

function getSeriesErrors(series: LoadedSeries): Record<TestSize, string | null> {
  const errors = {} as Record<TestSize, string | null>
  for (const size of TEST_SIZE_OPTIONS) {
    const validation = validateSeries(series, MIN_YEARS + size)
    errors[size] = validation.ok ? null : validation.reason
  }
  return errors
}

function toTestSize(value: number | undefined): TestSize {
  return TEST_SIZE_OPTIONS.find((size) => size === value) ?? TEST_SIZE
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

interface EvaluationResultsProps {
  subtitle: string
  evaluation: LatestEvaluation
  points: EvaluationPointRow[] | null
}

function EvaluationResults({ subtitle, evaluation, points }: EvaluationResultsProps) {
  const testFrom = evaluation.trainTo + 1
  const testTo = evaluation.trainTo + evaluation.testSize
  const evaluatedOn = evaluation.evaluatedAt.toLocaleDateString("en-US", { dateStyle: "medium" })

  return (
    <Stack gap="6" minW="0" alignSelf="start">
      <Stack gap="1">
        <Heading as="h2" size="lg" color="fg.heading">
          Evaluation Metrics
        </Heading>
        <Text textStyle="sm" color="fg.muted">
          {subtitle}
        </Text>
      </Stack>
      <MetricCards metrics={evaluation} />
      <Text textStyle="sm" color="fg.muted">
        Trained on{" "}
        <Text as="span" fontFamily="mono">
          {evaluation.trainFrom}–{evaluation.trainTo}
        </Text>
        , tested on{" "}
        <Text as="span" fontFamily="mono">
          {testFrom}–{testTo}
        </Text>{" "}
        · evaluated {evaluatedOn}
      </Text>
      {points && <EvaluationTable points={points} />}
    </Stack>
  )
}

export default async function EvaluationPage({ searchParams }: EvaluationPageProps) {
  const user = await requirePermission("evaluation:Read")
  const params = await searchParams
  const irrigationParam = seriesIrrigationSchema.safeParse(params.irrigation)
  const irrigation: SeriesIrrigation = irrigationParam.success ? irrigationParam.data : "IRRIGATED"

  const [locations, model] = await Promise.all([getLocationOptions(), getActiveModel()])
  const selected = locations.find((option) => option.value === params.location) ?? locations[0]
  const [series, evaluation] = selected
    ? await Promise.all([
        loadSeries(selected.value, irrigation),
        model ? getLatestEvaluation(model.id, selected.value, irrigation) : null,
      ])
    : [null, null]
  const points = series && model && evaluation ? recomputePoints(series, model, evaluation) : null

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader
            breadcrumb="Model Evaluation"
            title="Model Evaluation"
            subtitle="MAE, RMSE and MAPE on a chronological holdout, plus user feedback."
          />
          {!selected || !series ? (
            <EmptyCard title="No locations yet" message="Add a location and its production data first." />
          ) : (
            <Grid templateColumns={{ base: "1fr", lg: "minmax(0, 24rem) 1fr" }} gap="6">
              <EvaluationControls
                locations={locations}
                selectedLocationId={selected.value}
                irrigation={irrigation}
                initialTestSize={toTestSize(evaluation?.testSize)}
                modelLabel={model ? formatModelLabel(model) : null}
                seriesErrors={getSeriesErrors(series)}
                canRun={can(user, "evaluation:Run")}
              />
              {evaluation ? (
                <EvaluationResults
                  subtitle={`${selected.label} · ${SERIES_LABELS[irrigation]}`}
                  evaluation={evaluation}
                  points={points}
                />
              ) : (
                <EmptyCard
                  title="Evaluation Metrics"
                  message="No evaluation yet for the active model at this location and irrigation status."
                />
              )}
            </Grid>
          )}
          <UserFeedbackSection
            userId={user.id}
            canRead={can(user, "feedback:Read")}
            canSubmit={can(user, "feedback:Submit")}
          />
        </Stack>
      </Container>
    </AppShell>
  )
}
