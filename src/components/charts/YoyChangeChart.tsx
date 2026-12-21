"use client"

import { Chart, useChart } from "@chakra-ui/charts"
import { Box, Text } from "@chakra-ui/react"
import { useRef } from "react"
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts"
import { ChartCard, EmptyChart } from "@/components/charts/ChartCard"
import { ChartExportButtons } from "@/components/charts/ChartExportButtons"
import { formatSignedMt, formatThousands } from "@/lib/chart-format"
import type { YoyChangePoint } from "@/types/charts"

interface YoyChangeChartProps {
  number?: number
  subtitle: string
  data: YoyChangePoint[]
}

function YoyTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const point = payload?.[0]?.payload as YoyChangePoint | undefined
  if (!active || !point) return null
  return (
    <Box bg="bg.panel" borderWidth="1px" borderColor="border" rounded="md" px="3" py="2" boxShadow="md" textStyle="xs">
      <Text>
        <Text as="span" fontWeight="semibold">
          {point.year}
        </Text>{" "}
        · YoY Change: {formatSignedMt(point.change)}
      </Text>
    </Box>
  )
}

function ChangeBars({ data }: { data: YoyChangePoint[] }) {
  const chart = useChart({ data, series: [{ name: "change", label: "YoY Change (MT)", color: "chart.actual" }] })
  const positive = chart.color("chart.actual")
  const negative = chart.color("danger.solid")

  return (
    <Chart.Root maxH="sm" chart={chart}>
      <BarChart responsive data={chart.data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={chart.color("border.subtle")} vertical={false} />
        <XAxis dataKey={chart.key("year")} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis width={56} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatThousands} />
        <Tooltip animationDuration={100} cursor={{ fill: chart.color("bg.muted") }} content={<YoyTooltip />} />
        <ReferenceLine y={0} stroke={chart.color("fg.muted")} />
        <Bar dataKey={chart.key("change")} name="change" isAnimationActive={false}>
          {chart.data.map((point) => (
            <Cell key={point.year} fill={point.change < 0 ? negative : positive} />
          ))}
        </Bar>
      </BarChart>
    </Chart.Root>
  )
}

export function YoyChangeChart({ number, subtitle, data }: YoyChangeChartProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const getCsv = () => ({ header: ["Year", "YoY Change (MT)"], rows: data.map((point) => [point.year, point.change]) })

  return (
    <ChartCard
      number={number}
      title="Annual Production Changes"
      subtitle={subtitle}
      bodyRef={bodyRef}
      actions={<ChartExportButtons slug="yoy-change" targetRef={bodyRef} getCsv={getCsv} disabled={data.length === 0} />}
    >
      {data.length === 0 ? <EmptyChart message="Needs at least two consecutive years." /> : <ChangeBars data={data} />}
    </ChartCard>
  )
}
