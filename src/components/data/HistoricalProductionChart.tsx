"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { Card, Text } from "@chakra-ui/react"
import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts"
import { IRRIGATION_LABELS, type ProductionChartPoint } from "@/types/production"

interface HistoricalProductionChartProps {
  locationName: string
  data: ProductionChartPoint[]
}

const COMPACT_FORMAT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const FULL_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

function formatTooltipValue(value: unknown): string {
  return typeof value === "number" ? `${FULL_FORMAT.format(value)} MT` : String(value)
}

export function HistoricalProductionChart({ locationName, data }: HistoricalProductionChartProps) {
  const chart = useChart({
    data,
    series: [
      { name: "irrigated", label: IRRIGATION_LABELS.IRRIGATED, color: "chart.irrigated" },
      { name: "nonIrrigated", label: IRRIGATION_LABELS.NON_IRRIGATED, color: "chart.nonIrrigated" },
    ],
  })

  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>Historical Rice Production</Card.Title>
        <Card.Description>{locationName}</Card.Description>
      </Card.Header>
      <Card.Body>
        {data.length === 0 ? (
          <Text color="fg.muted">No production data yet for this location.</Text>
        ) : (
          <Chart.Root maxH="md" chart={chart}>
            <LineChart responsive data={chart.data} margin={{ left: 0, right: 16 }}>
              <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
              <XAxis
                dataKey={chart.key("year")}
                axisLine={false}
                tickLine={false}
                tickMargin={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                tickFormatter={(value: number) => COMPACT_FORMAT.format(value)}
              />
              <Tooltip
                animationDuration={100}
                cursor={false}
                content={<Chart.Tooltip formatter={formatTooltipValue} />}
              />
              <Legend content={<Chart.Legend />} />
              {chart.series.map((item) => (
                <Line
                  key={item.name}
                  type="monotone"
                  dataKey={chart.key(item.name)}
                  name={item.name}
                  stroke={chart.color(item.color)}
                  fill={chart.color(item.color)}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </Chart.Root>
        )}
      </Card.Body>
    </Card.Root>
  )
}
