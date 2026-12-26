import { Badge, Box, Card, Center, Flex, Heading, Separator, Stack, Text } from "@chakra-ui/react"
import type { ReactNode } from "react"
import { LuSprout } from "react-icons/lu"
import { metricItems } from "@/components/evaluation/MetricCards"
import { ResidualChart } from "@/components/evaluation/ResidualChart"
import { ResidualSummary } from "@/components/evaluation/ResidualDiagnostics"
import { ForecastChart } from "@/components/prediction/ForecastChart"
import { ForecastTable } from "@/components/prediction/ForecastTable"
import { FittedParametersTable } from "@/components/reports/FittedParametersTable"
import { ScopeTiles } from "@/components/reports/ScopeTiles"
import { StationarityDiagnostics, type ReportStationarity } from "@/components/reports/StationarityDiagnostics"
import type { ProductionOutlook } from "@/generated/prisma/enums"
import { formatOrderWithSelection } from "@/lib/fitted-params"
import {
  formatMt,
  formatPercentVsHistorical,
  interpretationSegments,
  OUTLOOK_NOTE,
  OUTLOOK_TEXT,
  percentVsHistorical,
} from "@/lib/outlook-text"
import { REPORT_CARD_ID } from "@/lib/report"
import type { ModelOrder } from "@/types/model"
import type { FittedParameters, ForecastChartPoint, ForecastPointRow } from "@/types/prediction"
import type { EvaluationMetrics, EvaluationPointRow } from "@/types/evaluation"

export interface ReportPrediction {
  model: ModelOrder
  fit: FittedParameters
  lastActualYear: number
  outlook: ProductionOutlook
  historicalAvg: number
  forecastAvg: number
  points: ForecastPointRow[]
}

export interface ReportEvaluation extends EvaluationMetrics {
  trainFrom: number
  trainTo: number
  testSize: number
  evaluatedAt: Date
  // Empty for evaluations saved without holdout points.
  points: EvaluationPointRow[]
}

interface ReportBodyProps {
  generatedAt: string
  locationLabel: string
  irrigationLabel: string
  datasetSummary: string
  prediction: ReportPrediction
  evaluation: ReportEvaluation | null
  // False without `evaluation:Read`; the section then says so instead of showing metrics.
  canViewEvaluation: boolean
  chartData: ForecastChartPoint[]
  stationarity: ReportStationarity
}

// Fits the printable width of both A4 and Letter, so the chart is the same size on screen and paper.
const CHART_WIDTH = "680px"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack as="section" gap="3" data-pdf-section _print={{ breakInside: "avoid" }}>
      <Heading as="h2" size="md" color="fg.heading">
        {title}
      </Heading>
      {children}
    </Stack>
  )
}

function ReportTitle({ generatedAt }: { generatedAt: string }) {
  return (
    <Stack gap="4" data-pdf-section _print={{ breakInside: "avoid" }}>
      <Flex
        gap="4"
        justify="space-between"
        align={{ base: "start", sm: "center" }}
        direction={{ base: "column", sm: "row" }}
        _print={{ flexDirection: "row", alignItems: "center" }}
      >
        <Flex gap="3" align="center">
          <Center
            boxSize="12"
            rounded="xl"
            bg="brand.900"
            _dark={{ bg: "brand.800" }}
            // The PDF's light copy sits inside a page that may be dark, where `_dark` still matches.
            css={{ ".chakra-theme.light &": { bg: "brand.900" } }}
            color="accent.400"
            fontSize="2xl"
            flexShrink="0"
          >
            <LuSprout aria-hidden />
          </Center>
          <Stack gap="0">
            <Text fontFamily="heading" fontWeight="bold" fontSize="2xl" color="fg.heading" lineHeight="short">
              AniMo Analytical Report
            </Text>
            <Text textStyle="sm" color="fg.muted">
              ARIMA Time-Series Model for Estimating Rice Production
            </Text>
          </Stack>
        </Flex>
        <Stack gap="0" textAlign={{ base: "start", sm: "end" }} _print={{ textAlign: "end" }}>
          <Text textStyle="xs" color="fg.muted">
            Report Generation Date
          </Text>
          <Text fontFamily="mono" textStyle="sm" color="fg.heading">
            {generatedAt}
          </Text>
        </Stack>
      </Flex>
      <Box borderTopWidth="4px" borderColor="brand.900" />
    </Stack>
  )
}

function Interpretation({ prediction }: { prediction: ReportPrediction }) {
  return (
    <Text textStyle="sm" color="fg.muted">
      {interpretationSegments(prediction.model, prediction.points).map((segment, index) =>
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

function Outlook({ prediction }: { prediction: ReportPrediction }) {
  const text = OUTLOOK_TEXT[prediction.outlook]
  const percent = percentVsHistorical(prediction.forecastAvg, prediction.historicalAvg)
  return (
    <Stack gap="2" colorPalette={text.colorPalette}>
      <Flex gap="3" align="center" wrap="wrap">
        <Badge variant="solid" size="lg">
          {text.badge}
        </Badge>
        <Text>{text.outlook}</Text>
      </Flex>
      <Text textStyle="sm" fontWeight="medium" color="colorPalette.fg">
        {formatPercentVsHistorical(percent)}
      </Text>
      <Text textStyle="sm" color="fg.muted">
        Estimate avg. {formatMt(prediction.forecastAvg)} MT · Historical avg. {formatMt(prediction.historicalAvg)} MT
      </Text>
      <Text>
        <Text as="strong" fontWeight="semibold">
          Planting recommendation:
        </Text>{" "}
        {text.recommendation}
      </Text>
      <Text textStyle="xs" color="fg.muted">
        {OUTLOOK_NOTE}
      </Text>
    </Stack>
  )
}

function Evaluation({ evaluation, canView }: { evaluation: ReportEvaluation | null; canView: boolean }) {
  if (!canView) {
    return <Text color="fg.muted">You don&apos;t have access to evaluation results.</Text>
  }
  if (!evaluation) {
    return <Text color="fg.muted">Not evaluated yet.</Text>
  }
  const testFrom = evaluation.trainTo + 1
  const testTo = evaluation.trainTo + evaluation.testSize
  const evaluatedOn = evaluation.evaluatedAt.toLocaleDateString("en-US", { dateStyle: "medium" })
  return (
    <Stack gap="3">
      <ScopeTiles columns={3} tiles={metricItems(evaluation)} />
      <Text textStyle="sm" color="fg.muted">
        Test size: {evaluation.testSize} years ({testFrom}–{testTo}) · trained on {evaluation.trainFrom}–{evaluation.trainTo} ·
        evaluated {evaluatedOn}
      </Text>
    </Stack>
  )
}

function Residuals({ points }: { points: EvaluationPointRow[] }) {
  return (
    <Stack gap="3">
      <Box w="full" maxW={CHART_WIDTH} mx="auto" _print={{ w: CHART_WIDTH, maxW: "full" }}>
        <ResidualChart points={points} />
      </Box>
      <ResidualSummary points={points} />
    </Stack>
  )
}

export function ReportBody({
  generatedAt,
  locationLabel,
  irrigationLabel,
  datasetSummary,
  prediction,
  evaluation,
  canViewEvaluation,
  chartData,
  stationarity,
}: ReportBodyProps) {
  const tiles = [
    { label: "Selected Location", value: locationLabel },
    { label: "Irrigation Status", value: irrigationLabel },
    { label: "Historical Dataset Summary", value: datasetSummary },
    { label: "ARIMA Parameters", value: formatOrderWithSelection(prediction.model, prediction.fit) },
  ]

  const evaluationSection = (
    <Section title="Model Evaluation">
      <Evaluation evaluation={evaluation} canView={canViewEvaluation} />
    </Section>
  )
  const residualPoints = evaluation?.points ?? []
  const hasResiduals = residualPoints.length > 0

  return (
    <Card.Root
      id={REPORT_CARD_ID}
      variant="elevated"
      _print={{ borderWidth: "0", boxShadow: "none", rounded: "none", bg: "transparent", "--card-padding": "0" }}
    >
      <Card.Body gap="8">
        <ReportTitle generatedAt={generatedAt} />
        <Section title="Study Scope & Model Configuration">
          <ScopeTiles tiles={tiles} />
        </Section>
        <Section title="Fitted Parameters">
          <FittedParametersTable order={prediction.model} fit={prediction.fit} />
        </Section>
        <Section title="Stationarity Diagnostics (ADF)">
          <StationarityDiagnostics stationarity={stationarity} />
        </Section>
        <Section title="Historical vs. Estimated Production">
          <Box w="full" maxW={CHART_WIDTH} mx="auto" _print={{ w: CHART_WIDTH, maxW: "full" }}>
            <ForecastChart data={chartData} lastActualYear={prediction.lastActualYear} order={prediction.model} />
          </Box>
        </Section>
        <Section title="Estimated Production Table">
          <ForecastTable points={prediction.points} />
          <Interpretation prediction={prediction} />
        </Section>
        <Section title="Production Outlook & Planting Recommendation">
          <Outlook prediction={prediction} />
        </Section>
        {hasResiduals && evaluationSection}
        {/* One PDF section, so the closing note never lands on a page of its own. */}
        <Stack gap="8" data-pdf-section>
          {hasResiduals ? (
            <Section title="Residual Diagnostics">
              <Residuals points={residualPoints} />
            </Section>
          ) : (
            evaluationSection
          )}
          <Stack gap="3">
            <Separator />
            <Text textStyle="xs" color="fg.muted" textAlign="center">
              Generated by AniMo · Estimates are statistical projections, not guarantees.
            </Text>
          </Stack>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
