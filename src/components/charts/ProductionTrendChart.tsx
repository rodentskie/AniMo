"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { SegmentGroup } from "@chakra-ui/react"
import { useRef, useState } from "react"
import { Area, Brush, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from "recharts"
import { ChartCard, EmptyChart } from "@/components/charts/ChartCard"
import { ChartExportButtons } from "@/components/charts/ChartExportButtons"
import { formatThousands, formatTooltipValue } from "@/lib/chart-format"
import type { TrendChartType, YearTotal } from "@/types/charts"

interface ProductionTrendChartProps {
  number?: number
  subtitle: string
  data: YearTotal[]
  // Pass both to control the line/area toggle; leave both out to let the chart keep it.
  chartType?: TrendChartType
  onChartTypeChange?: (type: TrendChartType) => void
  // Changing it remounts the chart, which resets the brush zoom.
  zoomKey?: string | number
}

const SERIES_LABEL = "Historical Rice Production (MT)"
const AREA_OPACITY = 0.25
const CHART_TYPES: { value: TrendChartType; label: string }[] = [
  { value: "line", label: "Line" },
  { value: "area", label: "Area" },
]

function ChartTypeToggle({ value, onChange }: { value: TrendChartType; onChange: (type: TrendChartType) => void }) {
  return (
    <SegmentGroup.Root
      size="xs"
      value={value}
      onValueChange={(details) => {
        if (details.value === "line" || details.value === "area") onChange(details.value)
      }}
      aria-label="Chart format"
    >
      <SegmentGroup.Indicator />
      <SegmentGroup.Items items={CHART_TYPES} />
    </SegmentGroup.Root>
  )
}

function TrendPlot({ data, chartType }: { data: YearTotal[]; chartType: TrendChartType }) {
  const chart = useChart({ data, series: [{ name: "production", label: SERIES_LABEL, color: "chart.actual" }] })
  const color = chart.color("chart.actual")

  return (
    <Chart.Root maxH="md" chart={chart}>
      <ComposedChart responsive data={chart.data} margin={{ left: 0, right: 16, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
        <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={formatTooltipValue} />} />
        <Legend content={<Chart.Legend />} />
        {chartType === "area" ? (
          <Area
            type="monotone"
            dataKey={chart.key("production")}
            name="production"
            stroke={color}
            fill={color}
            fillOpacity={AREA_OPACITY}
            strokeWidth={2}
            dot={{ r: 3, fill: color }}
            isAnimationActive={false}
          />
        ) : (
          <Line
            type="monotone"
            dataKey={chart.key("production")}
            name="production"
            stroke={color}
            fill={color}
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        )}
        <Brush
          dataKey="year"
          height={28}
          travellerWidth={10}
          stroke={chart.color("brand.solid")}
          fill={chart.color("bg.surface")}
        />
      </ComposedChart>
    </Chart.Root>
  )
}

export function ProductionTrendChart({ number, subtitle, data, chartType, onChartTypeChange, zoomKey }: ProductionTrendChartProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [ownChartType, setOwnChartType] = useState<TrendChartType>("line")
  const type = chartType ?? ownChartType
  const setType = onChartTypeChange ?? setOwnChartType
  const getCsv = () => ({ header: ["Year", "Production (MT)"], rows: data.map((point) => [point.year, point.production]) })
  const plotKey = `${zoomKey ?? ""}-${data.length}-${data[0]?.year ?? ""}`

  return (
    <ChartCard
      number={number}
      title="Historical Rice Production Trend"
      subtitle={subtitle}
      bodyRef={bodyRef}
      actions={
        <>
          <ChartTypeToggle value={type} onChange={setType} />
          <ChartExportButtons slug="production-trend" targetRef={bodyRef} getCsv={getCsv} disabled={data.length === 0} />
        </>
      }
    >
      {data.length === 0 ? <EmptyChart /> : <TrendPlot key={plotKey} data={data} chartType={type} />}
    </ChartCard>
  )
}
