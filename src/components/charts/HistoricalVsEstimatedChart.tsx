"use client"

import { Button, EmptyState, Stack } from "@chakra-ui/react"
import NextLink from "next/link"
import { useRef, type ReactNode } from "react"
import { LuChartSpline, LuRefreshCw } from "react-icons/lu"
import { ChartCard } from "@/components/charts/ChartCard"
import { ChartExportButtons } from "@/components/charts/ChartExportButtons"
import { ForecastChart } from "@/components/prediction/ForecastChart"
import { formatModelOrder } from "@/types/model"
import type { LatestPredictionData } from "@/types/charts"
import type { ForecastChartPoint } from "@/types/prediction"
import { IRRIGATION_LABELS, type Irrigation } from "@/types/production"

interface HistoricalVsEstimatedChartProps {
  number?: number
  locationId: string
  locationLabel: string
  irrigation: Irrigation
  prediction: LatestPredictionData | null
  data: ForecastChartPoint[]
  // Shows "Re-run Estimation"; the estimation page needs `prediction:Read`.
  canEstimate: boolean
  // Extra controls before the export buttons, e.g. an irrigation select.
  extraActions?: ReactNode
}

function estimationHref(locationId: string, irrigation: Irrigation): string {
  const params = new URLSearchParams({ location: locationId, irrigation })
  return `/prediction?${params.toString()}`
}

function NoPrediction() {
  return (
    <EmptyState.Root size="sm">
      <EmptyState.Content>
        <EmptyState.Indicator color="brand.fg">
          <LuChartSpline />
        </EmptyState.Indicator>
        <Stack gap="1" textAlign="center">
          <EmptyState.Title>No estimation yet</EmptyState.Title>
          <EmptyState.Description>Run an ARIMA estimation for this location and irrigation status.</EmptyState.Description>
        </Stack>
      </EmptyState.Content>
    </EmptyState.Root>
  )
}

function toCsvRows(data: ForecastChartPoint[]) {
  return data.map((point) => [
    point.year,
    point.actual,
    // The join point repeats the last actual value; only real estimates go in the CSV.
    point.actual === null ? point.forecast : null,
    point.actual === null ? (point.range?.[0] ?? null) : null,
    point.actual === null ? (point.range?.[1] ?? null) : null,
  ])
}

export function HistoricalVsEstimatedChart({
  number,
  locationId,
  locationLabel,
  irrigation,
  prediction,
  data,
  canEstimate,
  extraActions,
}: HistoricalVsEstimatedChartProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const model = prediction ? ` · ${formatModelOrder(prediction.model)}` : ""
  const subtitle = `${locationLabel} (${IRRIGATION_LABELS[irrigation]})${model} — Solid: Historical · Dashed: Estimated`
  const getCsv = () => ({
    header: ["Year", "Historical (MT)", "Estimated (MT)", "95% Lower (MT)", "95% Upper (MT)"],
    rows: toCsvRows(data),
  })

  return (
    <ChartCard
      number={number}
      title="Historical vs. Estimated Production"
      subtitle={subtitle}
      bodyRef={bodyRef}
      actions={
        <>
          {extraActions}
          {canEstimate && (
            <Button asChild size="xs" variant="subtle" colorPalette="brand">
              <NextLink href={estimationHref(locationId, irrigation)}>
                <LuRefreshCw /> Re-run Estimation
              </NextLink>
            </Button>
          )}
          <ChartExportButtons slug="historical-vs-estimated" targetRef={bodyRef} getCsv={getCsv} disabled={!prediction} />
        </>
      }
    >
      {prediction ? <ForecastChart data={data} lastActualYear={prediction.lastActualYear} /> : <NoPrediction />}
    </ChartCard>
  )
}
