import type { jsPDF } from "jspdf"
import { downloadBlob } from "@/lib/csv-export"

// Browser only. jspdf and html-to-image are loaded on demand so they stay out of the page bundle.

// A4 portrait, in millimetres.
const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const MARGIN = 12
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const CONTENT_HEIGHT = PAGE_HEIGHT - MARGIN * 2
const SECTION_GAP = 8
// Baseline of the footer, inside the bottom margin.
const FOOTER_Y = PAGE_HEIGHT - 6
const FOOTER_FONT_SIZE = 8

// CSS pixels the report is laid out at: close to the A4 content width at 96 dpi, so text prints near its real size.
const LAYOUT_WIDTH = 720
const PIXEL_RATIO = 2
// Safari can draw the first image before its embedded fonts are decoded, so each section is drawn again.
const RASTER_ATTEMPTS = 3

// A section inside another one is captured with its parent.
const TOP_LEVEL_SECTIONS = "[data-pdf-section]:not([data-pdf-section] [data-pdf-section])"

interface ReportPdfOptions {
  fileName: string
  locationLabel: string
  seriesLabel: string
}

interface SectionImage {
  dataUrl: string
  width: number
  height: number
}

// An offscreen copy with a fixed width and light colors: tables aren't cut off on phones, text isn't tiny
// on wide screens, and the visible page doesn't change while it is captured. Responsive styles still
// follow the viewport, so a phone's PDF keeps the stacked tiles.
function mountLightCopy(card: HTMLElement): HTMLElement {
  const host = document.createElement("div")
  host.className = "chakra-theme light"
  host.inert = true
  host.setAttribute("aria-hidden", "true")
  Object.assign(host.style, {
    position: "fixed",
    top: "0",
    left: "-10000px",
    width: `${LAYOUT_WIDTH}px`,
    colorScheme: "light",
    color: "var(--chakra-colors-fg)",
  })
  const copy = card.cloneNode(true) as HTMLElement
  copy.removeAttribute("id")
  copy.style.setProperty("--card-padding", "0px")
  copy.style.borderWidth = "0"
  host.appendChild(copy)
  document.body.appendChild(host)
  return host
}

async function rasterizeSections(host: HTMLElement): Promise<SectionImage[]> {
  const { getFontEmbedCSS, toPng } = await import("html-to-image")
  await document.fonts.ready
  const fontEmbedCSS = await getFontEmbedCSS(host)
  const images: SectionImage[] = []
  // One at a time: parallel captures would hold every section's canvas in memory.
  for (const section of host.querySelectorAll<HTMLElement>(TOP_LEVEL_SECTIONS)) {
    const { width, height } = section.getBoundingClientRect()
    const dataUrl = await toPng(section, {
      pixelRatio: PIXEL_RATIO,
      backgroundColor: "#ffffff",
      fontEmbedCSS,
      stabilizationAttempts: RASTER_ATTEMPTS,
    })
    images.push({ dataUrl, width, height })
  }
  return images
}

// Sections go top to bottom and are never split; one taller than a page is scaled down to fit it.
function placeSections(pdf: jsPDF, images: SectionImage[]): void {
  let y = MARGIN
  for (const { dataUrl, width, height } of images) {
    const scale = Math.min(CONTENT_WIDTH / width, CONTENT_HEIGHT / height)
    const imageWidth = width * scale
    const imageHeight = height * scale
    if (y > MARGIN && y + imageHeight > PAGE_HEIGHT - MARGIN) {
      pdf.addPage()
      y = MARGIN
    }
    const x = MARGIN + (CONTENT_WIDTH - imageWidth) / 2
    pdf.addImage(dataUrl, "PNG", x, y, imageWidth, imageHeight, undefined, "FAST")
    y += imageHeight + SECTION_GAP
  }
}

function addFooters(pdf: jsPDF, { locationLabel, seriesLabel }: ReportPdfOptions): void {
  const pageCount = pdf.getNumberOfPages()
  pdf.setTextColor("#5C6660")
  for (let page = 1; page <= pageCount; page++) {
    const text = `AniMo Analytical Report · ${locationLabel} · ${seriesLabel} · page ${page} of ${pageCount}`
    pdf.setPage(page)
    pdf.setFontSize(FOOTER_FONT_SIZE)
    // A very long location name shrinks the footer instead of running off the page.
    pdf.setFontSize(FOOTER_FONT_SIZE * Math.min(1, CONTENT_WIDTH / pdf.getTextWidth(text)))
    pdf.text(text, PAGE_WIDTH / 2, FOOTER_Y, { align: "center" })
  }
}

export async function downloadReportPdf(card: HTMLElement, options: ReportPdfOptions): Promise<void> {
  // Copied before anything loads, so changing the location meanwhile can't mix two reports.
  const host = mountLightCopy(card)
  try {
    const [{ jsPDF }, images] = await Promise.all([import("jspdf"), rasterizeSections(host)])
    if (images.length === 0) throw new Error("The report has no sections")
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" })
    placeSections(pdf, images)
    addFooters(pdf, options)
    downloadBlob(options.fileName, pdf.output("blob"))
  } finally {
    host.remove()
  }
}
