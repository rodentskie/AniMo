import { Card, Grid, Stack, Text } from "@chakra-ui/react"
import { metricItems } from "@/components/evaluation/MetricCards"
import { formatStat } from "@/lib/fitted-params"
import type { RunMetrics } from "@/types/prediction"

interface EstimateKpiRowProps {
  metrics: RunMetrics
}

interface Kpi {
  label: string
  value: string
}

const EMPTY = "—"

// MAE, RMSE and MAPE use the Evaluation page's formatting, so the same run shows the same numbers.
function toKpis({ aicc, mae, rmse, mape }: RunMetrics): Kpi[] {
  const holdout =
    mae !== null && rmse !== null && mape !== null
      ? metricItems({ mae, rmse, mape }).map(({ label, value }) => ({ label, value }))
      : ["MAE", "RMSE", "MAPE"].map((label) => ({ label, value: EMPTY }))
  return [{ label: "AICc", value: formatStat(aicc) }, ...holdout]
}

export function EstimateKpiRow({ metrics }: EstimateKpiRowProps) {
  return (
    <Stack gap="2">
      <Grid templateColumns={{ base: "repeat(2, minmax(0, 1fr))", xl: "repeat(4, minmax(0, 1fr))" }} gap="4">
        {toKpis(metrics).map((kpi) => (
          <Card.Root key={kpi.label} size="sm" minW="0">
            <Card.Body gap="1">
              <Text textStyle="xs" color="fg.muted">
                {kpi.label}
              </Text>
              <Text fontFamily="mono" fontWeight="semibold" fontSize={{ base: "md", md: "lg" }} color="fg.heading" truncate>
                {kpi.value}
              </Text>
            </Card.Body>
          </Card.Root>
        ))}
      </Grid>
      <Text textStyle="xs" color="fg.muted">
        {metrics.testSize === null
          ? "No holdout metrics for this run."
          : `Holdout: last ${metrics.testSize} years`}
      </Text>
    </Stack>
  )
}
