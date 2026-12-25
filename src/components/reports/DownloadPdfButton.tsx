"use client"

import { Button } from "@chakra-ui/react"
import { useState } from "react"
import { LuFileText } from "react-icons/lu"
import { toaster } from "@/components/ui/toaster"
import { REPORT_CARD_ID, reportFileName } from "@/lib/report"
import { downloadReportPdf } from "@/lib/report-pdf"
import { SERIES_LABELS, type SeriesIrrigation } from "@/types/production"

interface DownloadPdfButtonProps {
  // Null when there are no locations yet.
  locationLabel: string | null
  irrigation: SeriesIrrigation
  disabled?: boolean
}

export function DownloadPdfButton({ locationLabel, irrigation, disabled = false }: DownloadPdfButtonProps) {
  const [generating, setGenerating] = useState(false)

  async function handleDownload() {
    if (!locationLabel) return
    setGenerating(true)
    try {
      const card = document.getElementById(REPORT_CARD_ID)
      if (!card) throw new Error("Report card not found")
      await downloadReportPdf(card, {
        fileName: reportFileName(locationLabel, irrigation, "pdf"),
        locationLabel,
        seriesLabel: SERIES_LABELS[irrigation],
      })
    } catch (error) {
      console.error("PDF report failed", error)
      toaster.create({ type: "error", title: "Couldn't create the PDF. Try Print → Save as PDF." })
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Button colorPalette="brand" onClick={handleDownload} loading={generating} disabled={disabled || !locationLabel}>
      <LuFileText /> Download as PDF
    </Button>
  )
}
