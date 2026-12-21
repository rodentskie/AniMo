"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { useRef } from "react"
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts"
import { ChartCard, EmptyChart } from "@/components/charts/ChartCard"
import { ChartExportButtons } from "@/components/charts/ChartExportButtons"
import { formatThousands, formatTooltipValue } from "@/lib/chart-format"
import type { IrrigationComparisonPoint, IrrigationFilter } from "@/types/charts"
import { IRRIGATION_LABELS, type Irrigation } from "@/types/production"

interface IrrigationComparisonChartProps {
  number?: number
  subtitle: string
  data: IrrigationComparisonPoint[]
  // Only the statuses it allows get bars, legend entries and CSV columns.
  irrigation?: IrrigationFilter
}

interface StatusSeries {
  status: Irrigation
  name: "irrigated" | "nonIrrigated"
  color: string
}

const STATUS_SERIES: StatusSeries[] = [
  { status: "IRRIGATED", name: "irrigated", color: "chart.irrigated" },
  { status: "NON_IRRIGATED", name: "nonIrrigated", color: "chart.nonIrrigated" },
]

const visibleSeries = (irrigation: IrrigationFilter) =>
  STATUS_SERIES.filter((item) => irrigation === "ALL" || item.status === irrigation)

function ComparisonBars({ data, series }: { data: IrrigationComparisonPoint[]; series: StatusSeries[] }) {
  const chart = useChart({
    data,
    series: series.map((item) => ({ name: item.name, label: IRRIGATION_LABELS[item.status], color: item.color })),
  })

  return (
    <Chart.Root maxH="sm" chart={chart}>
      <BarChart responsive data={chart.data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
        <Tooltip
          animationDuration={100}
          cursor={{ fill: chart.color("bg.muted") }}
          content={<Chart.Tooltip formatter={formatTooltipValue} />}
        />
        <Legend content={<Chart.Legend />} />
        {chart.series.map((item) => (
          <Bar
            key={item.name}
            dataKey={chart.key(item.name)}
            name={item.name}
            fill={chart.color(item.color)}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </Chart.Root>
  )
}

export function IrrigationComparisonChart({ number, subtitle, data, irrigation = "ALL" }: IrrigationComparisonChartProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const series = visibleSeries(irrigation)
  const getCsv = () => ({
    header: ["Year", ...series.map((item) => `${IRRIGATION_LABELS[item.status]} (MT)`)],
    rows: data.map((point) => [point.year, ...series.map((item) => point[item.name])]),
  })

  return (
    <ChartCard
      number={number}
      title="Irrigation Status Comparison"
      subtitle={subtitle}
      bodyRef={bodyRef}
      actions={<ChartExportButtons slug="irrigation-comparison" targetRef={bodyRef} getCsv={getCsv} disabled={data.length === 0} />}
    >
      {data.length === 0 ? <EmptyChart /> : <ComparisonBars data={data} series={series} />}
    </ChartCard>
  )
}
