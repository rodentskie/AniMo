"use client"

import { Button, HStack } from "@chakra-ui/react"
import { useState, type RefObject } from "react"
import { LuFileSpreadsheet, LuImage } from "react-icons/lu"
import { toaster } from "@/components/ui/toaster"
import { downloadChartPng } from "@/lib/chart-png"
import { downloadCsv, toCsv, todayStamp } from "@/lib/csv-export"
import type { ChartCsv } from "@/types/charts"

interface ChartExportButtonsProps {
  slug: string
  targetRef: RefObject<HTMLElement | null>
  getCsv: () => ChartCsv
  disabled?: boolean
}

const fileName = (slug: string, extension: string) => `animo-${slug}-${todayStamp()}.${extension}`

export function ChartExportButtons({ slug, targetRef, getCsv, disabled = false }: ChartExportButtonsProps) {
  const [exporting, setExporting] = useState(false)

  async function handlePng() {
    if (!targetRef.current) return
    setExporting(true)
    try {
      await downloadChartPng(targetRef.current, fileName(slug, "png"))
    } catch (error) {
      toaster.create({ type: "error", title: error instanceof Error ? error.message : "Could not export the chart" })
    } finally {
      setExporting(false)
    }
  }

  function handleCsv() {
    const { header, rows } = getCsv()
    downloadCsv(fileName(slug, "csv"), toCsv(header, rows))
  }

  return (
    <HStack gap="2">
      <Button size="xs" variant="outline" onClick={handlePng} loading={exporting} disabled={disabled}>
        <LuImage /> PNG
      </Button>
      <Button size="xs" variant="outline" onClick={handleCsv} disabled={disabled}>
        <LuFileSpreadsheet /> CSV
      </Button>
    </HStack>
  )
}
