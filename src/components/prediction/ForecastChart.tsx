"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { Area, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis, type DefaultLegendContentProps, type DotItemDotProps } from "recharts"
import type { ForecastChartPoint } from "@/types/prediction"

interface ForecastChartProps {
  data: ForecastChartPoint[]
}

const COMPACT_FORMAT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const FULL_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

function formatTooltipValue(value: unknown): string {
  if (Array.isArray(value)) return `${FULL_FORMAT.format(value[0])} – ${FULL_FORMAT.format(value[1])} MT`
  return typeof value === "number" ? `${FULL_FORMAT.format(value)} MT` : String(value)
}

// The 95% band is drawn but not listed in the legend, which shows only "Actual" and "Forecast".
function ForecastLegend(props: DefaultLegendContentProps) {
  return <Chart.Legend {...props} payload={props.payload?.filter((item) => item.type !== "none")} />
}

// The forecast line starts on the last actual point; skip its dot there so it doesn't cover the actual dot.
function renderForecastDot({ cx, cy, index, stroke, payload }: DotItemDotProps) {
  const point: ForecastChartPoint = payload
  const key = `forecast-dot-${index}`
  if (cx === undefined || cy === undefined || point.actual !== null) return <g key={key} />
  return <circle key={key} cx={cx} cy={cy} r={3} fill={stroke} stroke={stroke} />
}

export function ForecastChart({ data }: ForecastChartProps) {
  const chart = useChart({
    data,
    series: [
      { name: "actual", label: "Actual", color: "green.solid" },
      { name: "forecast", label: "Forecast", color: "orange.solid", strokeDasharray: "5 5" },
    ],
  })

  return (
    <Chart.Root maxH="md" chart={chart}>
      <ComposedChart responsive data={chart.data} margin={{ left: 0, right: 16 }}>
        <CartesianGrid stroke={chart.color("border.muted")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis
          width={72}
          axisLine={false}
          tickLine={false}
          tickMargin={8}
          tickFormatter={(value: number) => `${COMPACT_FORMAT.format(value)} MT`}
        />
        <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={formatTooltipValue} />} />
        <Legend content={ForecastLegend} />
        <Area
          dataKey={chart.key("range")}
          name="95% range"
          legendType="none"
          stroke="none"
          fill={chart.color("orange.solid")}
          fillOpacity={0.15}
          connectNulls={false}
          isAnimationActive={false}
        />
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
            dot={item.name === "forecast" ? renderForecastDot : { r: 3 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </ComposedChart>
    </Chart.Root>
  )
}
