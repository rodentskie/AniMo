import { Card, Grid, Stat } from "@chakra-ui/react"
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
    { label: "MAE", value: `${COMPACT_FORMAT.format(metrics.mae)} MT`, help: "Average absolute error." },
    { label: "RMSE", value: `${COMPACT_FORMAT.format(metrics.rmse)} MT`, help: "Square root of the average squared error." },
    { label: "MAPE", value: `${PERCENT_FORMAT.format(metrics.mape)}%`, help: "Average percentage error." },
  ]
}

export function MetricCards({ metrics }: MetricCardsProps) {
  const cards = metricItems(metrics)

  return (
    <Grid templateColumns={{ base: "1fr", md: "repeat(3, minmax(0, 1fr))" }} gap="6">
      {cards.map((card) => (
        <Card.Root key={card.label} minW="0">
          <Card.Body>
            <Stat.Root>
              <Stat.Label>{card.label}</Stat.Label>
              <Stat.ValueText>{card.value}</Stat.ValueText>
              <Stat.HelpText>{card.help}</Stat.HelpText>
            </Stat.Root>
          </Card.Body>
        </Card.Root>
      ))}
    </Grid>
  )
}
