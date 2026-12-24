import { Badge, Button, Card, HStack, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import type { ReactNode } from "react"
import { LuChartSpline, LuFileText } from "react-icons/lu"
import type { ProductionOutlook } from "@/generated/prisma/enums"
import { OUTLOOK_TEXT, trendSegments, uncertaintySegments, type TextSegment } from "@/lib/outlook-text"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import type { ForecastPointRow } from "@/types/prediction"
import { formatYearSpan } from "@/lib/report"
import { SERIES_LABELS, type SeriesIrrigation } from "@/types/production"

export interface InterpretationSeries {
  locationId: string
  locationLabel: string
  irrigation: SeriesIrrigation
  model: ModelOrder
  createdAt: Date
  outlook: ProductionOutlook
  // The historical years the estimate was fitted on.
  firstActualYear: number
  lastActualYear: number
  points: ForecastPointRow[]
}

const BADGE_PALETTES: Record<SeriesIrrigation, string> = {
  IRRIGATED: "brand",
  NON_IRRIGATED: "accent",
  COMBINED: "gray",
}

interface InterpretationCardProps {
  series: InterpretationSeries
}

function Segments({ segments }: { segments: TextSegment[] }) {
  return (
    <Text color="fg.muted">
      {segments.map((segment, index) =>
        segment.strong ? (
          <Text as="strong" key={index} color="fg" fontWeight="semibold" fontFamily="mono">
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  )
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap="1">
      <Text textStyle="xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wide" color="fg.muted">
        {label}
      </Text>
      {children}
    </Stack>
  )
}

export function InterpretationCard({ series }: InterpretationCardProps) {
  const text = OUTLOOK_TEXT[series.outlook]
  const trend = trendSegments(series.points)
  const uncertainty = uncertaintySegments(series.points)
  const query = { irrigation: series.irrigation }
  const predictionHref = `/prediction?${new URLSearchParams({ location: series.locationId, ...query }).toString()}`
  const reportHref = `/reports?${new URLSearchParams({ locationId: series.locationId, ...query }).toString()}`
  const estimatedOn = series.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })

  return (
    <Card.Root minW="0">
      <Card.Header gap="2">
        <HStack gap="2" wrap="wrap">
          <Card.Title>{series.locationLabel}</Card.Title>
          <Badge variant="subtle" colorPalette={BADGE_PALETTES[series.irrigation]}>
            {SERIES_LABELS[series.irrigation]}
          </Badge>
        </HStack>
        <Card.Description>
          <Text as="span" fontFamily="mono">
            {formatModelOrder(series.model)}
          </Text>{" "}
          · Estimated on {estimatedOn}
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <Section label="Historical Dataset Summary">
            <Text fontFamily="mono">{formatYearSpan(series.firstActualYear, series.lastActualYear)}</Text>
          </Section>
          <Section label="Outlook">
            <HStack gap="2" align="start" colorPalette={text.colorPalette}>
              <Badge variant="solid" flexShrink="0">
                {text.badge}
              </Badge>
              <Text>{text.outlook}</Text>
            </HStack>
          </Section>
          {trend.length > 0 && (
            <Section label="Trend">
              <Segments segments={trend} />
            </Section>
          )}
          {uncertainty.length > 0 && (
            <Section label="Uncertainty">
              <Segments segments={uncertainty} />
              <Text textStyle="xs" color="fg.muted">
                A wider interval means less certainty.
              </Text>
            </Section>
          )}
          <Section label="Recommendation">
            <Text>{text.recommendation}</Text>
          </Section>
        </Stack>
      </Card.Body>
      <Card.Footer gap="3" flexWrap="wrap">
        <Button asChild size="sm" colorPalette="brand">
          <NextLink href={predictionHref}>
            <LuChartSpline /> View Estimation
          </NextLink>
        </Button>
        <Button asChild size="sm" variant="outline">
          <NextLink href={reportHref}>
            <LuFileText /> Open Report
          </NextLink>
        </Button>
      </Card.Footer>
    </Card.Root>
  )
}
