import { Card, Grid, Text } from "@chakra-ui/react"
import { formatMt } from "@/lib/outlook-text"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import type { ForecastPointRow } from "@/types/prediction"

interface EstimateKpiRowProps {
  model: ModelOrder
  lastActualYear: number
  points: ForecastPointRow[]
}

interface Kpi {
  label: string
  value: string
}

function toKpis({ model, lastActualYear, points }: EstimateKpiRowProps): Kpi[] {
  const first = points[0]
  const last = points[points.length - 1]
  return [
    { label: "Model", value: formatModelOrder(model) },
    { label: "Last Actual Year", value: String(lastActualYear) },
    { label: `First Estimate (MT, ${first?.year ?? "—"})`, value: first ? formatMt(first.production) : "—" },
    { label: `Final Estimate (MT, ${last?.year ?? "—"})`, value: last ? formatMt(last.production) : "—" },
  ]
}

export function EstimateKpiRow(props: EstimateKpiRowProps) {
  return (
    <Grid templateColumns={{ base: "repeat(2, minmax(0, 1fr))", xl: "repeat(4, minmax(0, 1fr))" }} gap="4">
      {toKpis(props).map((kpi) => (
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
  )
}
