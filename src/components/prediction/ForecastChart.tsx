"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { Box, HStack, Text } from "@chakra-ui/react"
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, Tooltip, XAxis, YAxis, type DotItemDotProps } from "recharts"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import type { ForecastChartPoint } from "@/types/prediction"

interface ForecastChartProps {
  data: ForecastChartPoint[]
  lastActualYear: number
  // The run's order, shown in the estimate's legend label.
  order: ModelOrder
}

const THOUSANDS_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
const FULL_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

const ACTUAL_LABEL = "Historical Production (MT)"
const estimateLabel = (order: ModelOrder) => `${formatModelOrder(order)} Estimated Production (MT)`
const BAND_LABEL = "95% Confidence Interval"
const BAND_OPACITY = 0.2

// e.g. 650000 → "650k"
function formatThousands(value: number): string {
  return Math.abs(value) >= 1000 ? `${THOUSANDS_FORMAT.format(value / 1000)}k` : THOUSANDS_FORMAT.format(value)
}

function formatTooltipValue(value: unknown): string {
  if (Array.isArray(value)) return `${FULL_FORMAT.format(value[0])} – ${FULL_FORMAT.format(value[1])} MT`
  return typeof value === "number" ? `${FULL_FORMAT.format(value)} MT` : String(value)
}

// The estimate line starts on the last actual point; skip its dot there so it doesn't cover the actual dot.
function renderEstimateDot({ cx, cy, index, stroke, payload }: DotItemDotProps) {
  const point: ForecastChartPoint = payload
  const key = `estimate-dot-${index}`
  if (cx === undefined || cy === undefined || point.actual !== null) return <g key={key} />
  return <circle key={key} cx={cx} cy={cy} r={3} fill={stroke} stroke={stroke} />
}

function ForecastLegend({ estimateLabel }: { estimateLabel: string }) {
  return (
    <HStack gap={{ base: "3", md: "5" }} wrap="wrap" justify="center" textStyle="xs" color="fg.muted">
      <HStack gap="1.5">
        <Box w="4" h="3" rounded="sm" bg="chart.estimate" opacity={BAND_OPACITY + 0.15} />
        <Text>{BAND_LABEL}</Text>
      </HStack>
      <HStack gap="1.5">
        <Box w="5" borderTopWidth="2px" borderStyle="dashed" borderColor="chart.estimate" />
        <Text>{estimateLabel}</Text>
      </HStack>
      <HStack gap="1.5">
        <Box w="5" borderTopWidth="2px" borderColor="chart.actual" />
        <Text>{ACTUAL_LABEL}</Text>
      </HStack>
    </HStack>
  )
}

export function ForecastChart({ data, lastActualYear, order }: ForecastChartProps) {
  const label = estimateLabel(order)
  const chart = useChart({
    data,
    series: [
      { name: "actual", label: ACTUAL_LABEL, color: "chart.actual" },
      { name: "forecast", label, color: "chart.estimate", strokeDasharray: "5 5" },
    ],
  })

  return (
    <Box>
      {/* The grid row passes the capped height on; Safari sizes the chart from the uncapped one otherwise. */}
      <Chart.Root
        maxH="md"
        display="grid"
        gridTemplateColumns="minmax(0, 1fr)"
        gridTemplateRows="minmax(0, 1fr)"
        chart={chart}
      >
        <ComposedChart responsive data={chart.data} margin={{ left: 0, right: 16, top: 8 }}>
          <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
          <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
          <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={formatTooltipValue} />} />
          <ReferenceLine x={lastActualYear} stroke={chart.color("fg.muted")} strokeDasharray="4 4" />
          <Area
            dataKey={chart.key("range")}
            name={BAND_LABEL}
            stroke="none"
            fill={chart.color("chart.estimate")}
            fillOpacity={BAND_OPACITY}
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
              dot={item.name === "forecast" ? renderEstimateDot : { r: 3 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </Chart.Root>
      <Box mt="3">
        <ForecastLegend estimateLabel={label} />
      </Box>
    </Box>
  )
}
