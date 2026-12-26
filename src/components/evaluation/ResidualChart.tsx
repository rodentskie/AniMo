"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { Box, Text } from "@chakra-ui/react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"
import { formatSignedMt, formatThousands, formatTooltipValue } from "@/lib/chart-format"
import { formatSignedPercent, toResiduals, type ResidualPoint } from "@/lib/residuals"
import type { EvaluationPointRow } from "@/types/evaluation"

interface PointsChartProps {
  points: EvaluationPointRow[]
}

function ResidualTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const point = payload?.[0]?.payload as ResidualPoint | undefined
  if (!active || !point) return null
  return (
    <Box bg="bg.panel" borderWidth="1px" borderColor="border" rounded="md" px="3" py="2" boxShadow="md" textStyle="xs">
      <Text>
        <Text as="span" fontWeight="semibold">
          {point.year}
        </Text>{" "}
        · Residual: {formatSignedMt(point.residual)}
        {point.percentError !== null && ` (${formatSignedPercent(point.percentError)})`}
      </Text>
    </Box>
  )
}

// Bars of actual − predicted for each held-out year.
export function ResidualChart({ points }: PointsChartProps) {
  const chart = useChart({
    data: toResiduals(points),
    series: [{ name: "residual", label: "Residual (MT)", color: "chart.actual" }],
  })
  const positive = chart.color("chart.actual")
  const negative = chart.color("danger.solid")

  return (
    <Chart.Root maxH="xs" chart={chart}>
      <BarChart responsive data={chart.data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
        <Tooltip animationDuration={100} cursor={{ fill: chart.color("bg.muted") }} content={<ResidualTooltip />} />
        <ReferenceLine y={0} stroke={chart.color("fg.muted")} />
        <Bar dataKey={chart.key("residual")} name="residual" maxBarSize={64} isAnimationActive={false}>
          {chart.data.map((point) => (
            <Cell key={point.year} fill={point.residual < 0 ? negative : positive} />
          ))}
        </Bar>
      </BarChart>
    </Chart.Root>
  )
}

export function HoldoutChart({ points }: PointsChartProps) {
  const chart = useChart({
    data: points,
    series: [
      { name: "actual", label: "Actual (MT)", color: "chart.actual" },
      { name: "predicted", label: "Predicted (MT)", color: "chart.estimate", strokeDasharray: "5 5" },
    ],
  })

  return (
    <Chart.Root maxH="xs" chart={chart}>
      <LineChart responsive data={chart.data} margin={{ left: 0, right: 16, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} padding={{ left: 16, right: 16 }} />
        <YAxis
          width={56}
          domain={["auto", "auto"]}
          axisLine={false}
          tickLine={false}
          tickMargin={8}
          tickFormatter={formatThousands}
        />
        <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={formatTooltipValue} />} />
        <Legend content={<Chart.Legend />} />
        {chart.series.map((item) => (
          <Line
            key={item.name}
            type="linear"
            dataKey={chart.key(item.name)}
            name={item.name}
            stroke={chart.color(item.color)}
            fill={chart.color(item.color)}
            strokeDasharray={item.strokeDasharray}
            strokeWidth={2}
            dot={{ r: 3, strokeDasharray: "none" }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </Chart.Root>
  )
}
