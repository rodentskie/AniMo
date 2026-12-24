import { Card, Grid, Stack, Text } from "@chakra-ui/react"
import type { EvaluationMetrics } from "@/types/evaluation"

interface MetricCardsProps {
  metrics: EvaluationMetrics
}

const COMPACT_FORMAT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const PERCENT_FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export interface MetricItem {
  label: string
  value: string
  help: string
}

// Shared with the report, so both show the same numbers.
export function metricItems(metrics: EvaluationMetrics): MetricItem[] {
  return [
    { label: "MAE", value: `${COMPACT_FORMAT.format(metrics.mae)} MT`, help: "Average absolute error, in MT." },
    { label: "RMSE", value: `${COMPACT_FORMAT.format(metrics.rmse)} MT`, help: "Like MAE, but punishes larger misses more." },
    { label: "MAPE", value: `${PERCENT_FORMAT.format(metrics.mape)}%`, help: "Average % error against the actual values." },
  ]
}

export function MetricCards({ metrics }: MetricCardsProps) {
  const cards = metricItems(metrics)

  return (
    <Grid templateColumns={{ base: "1fr", md: "repeat(3, minmax(0, 1fr))" }} gap="6">
      {cards.map((card) => (
        <Card.Root key={card.label} minW="0">
          <Card.Body>
            <Stack gap="1">
              <Text textStyle="sm" fontWeight="medium" color="fg.muted">
                {card.label}
              </Text>
              <Text fontFamily="mono" fontWeight="bold" fontSize={{ base: "2xl", md: "3xl" }} color="fg.heading" truncate>
                {card.value}
              </Text>
              <Text textStyle="xs" color="fg.muted">
                {card.help}
              </Text>
            </Stack>
          </Card.Body>
        </Card.Root>
      ))}
    </Grid>
  )
}
