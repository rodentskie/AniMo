"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { useRef } from "react"
import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts"
import { ChartCard, EmptyChart } from "@/components/charts/ChartCard"
import { ChartExportButtons } from "@/components/charts/ChartExportButtons"
import { formatThousands, formatTooltipValue } from "@/lib/chart-format"
import type { LocationChip, LocationComparisonRow } from "@/types/charts"

interface LocationComparisonChartProps {
  number?: number
  subtitle: string
  locations: LocationChip[]
  data: LocationComparisonRow[]
}

interface LineStyle {
  color: string
  dashed?: boolean
}

// Forest solid, forest dashed, gold, then other palette colors.
const LINE_STYLES: LineStyle[] = [
  { color: "chart.actual" },
  { color: "chart.actual", dashed: true },
  { color: "chart.estimate" },
  { color: "blue.500" },
  { color: "purple.500" },
  { color: "teal.500" },
  { color: "pink.500" },
  { color: "cyan.600" },
]

const lineStyle = (index: number): LineStyle => {
  const base = LINE_STYLES[index % LINE_STYLES.length]
  // Past the palette, repeat it dashed so lines stay distinct.
  return index >= LINE_STYLES.length ? { ...base, dashed: !base.dashed } : base
}

function ComparisonPlot({ locations, data }: { locations: LocationChip[]; data: LocationComparisonRow[] }) {
  const chart = useChart({
    data,
    series: locations.map((location, index) => {
      const style = lineStyle(index)
      return { name: location.id, label: location.label, color: style.color, strokeDasharray: style.dashed ? "6 4" : undefined }
    }),
  })

  return (
    <Chart.Root maxH="md" chart={chart}>
      <LineChart responsive data={chart.data} margin={{ left: 0, right: 16, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
        <Tooltip animationDuration={100} content={<Chart.Tooltip formatter={formatTooltipValue} />} />
        <Legend content={<Chart.Legend />} />
        {chart.series.map((item) => (
          <Line
            key={item.name}
            type="monotone"
            dataKey={chart.key(item.name)}
            name={item.name}
            stroke={chart.color(item.color)}
            fill={chart.color(item.color)}
            strokeDasharray={item.strokeDasharray}
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </Chart.Root>
  )
}

export function LocationComparisonChart({ number, subtitle, locations, data }: LocationComparisonChartProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const getCsv = () => ({
    header: ["Year", ...locations.map((location) => `${location.label} (MT)`)],
    rows: data.map((row) => [row.year, ...locations.map((location) => row[location.id] ?? null)]),
  })

  return (
    <ChartCard
      number={number}
      title="Location Comparison"
      subtitle={subtitle}
      bodyRef={bodyRef}
      actions={<ChartExportButtons slug="location-comparison" targetRef={bodyRef} getCsv={getCsv} disabled={data.length === 0} />}
    >
      {data.length === 0 ? <EmptyChart /> : <ComparisonPlot locations={locations} data={data} />}
    </ChartCard>
  )
}
