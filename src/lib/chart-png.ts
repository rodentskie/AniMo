// Browser only: renders a chart's SVG to a PNG and downloads it.

// Theme colors are CSS variables, which don't resolve once the SVG is drawn as an image,
// so the computed value of each of these properties is written inline on the copy.
const INLINED_PROPERTIES = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-opacity",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "visibility",
] as const

// Device pixels per CSS pixel, at least 2, so the image stays sharp on any screen.
const MIN_SCALE = 2
const PADDING = 16

function inlineStyles(source: Element, target: Element): void {
  const computed = getComputedStyle(source)
  const style = INLINED_PROPERTIES.map((property) => `${property}:${computed.getPropertyValue(property)}`).join(";")
  target.setAttribute("style", style)
  for (let i = 0; i < source.children.length; i++) {
    const child = target.children[i]
    if (child) inlineStyles(source.children[i], child)
  }
}

function serialize(svg: SVGSVGElement, width: number, height: number): string {
  const copy = svg.cloneNode(true) as SVGSVGElement
  inlineStyles(svg, copy)
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  copy.setAttribute("width", String(width))
  copy.setAttribute("height", String(height))
  return new XMLSerializer().serializeToString(copy)
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Could not render the chart image"))
    image.src = url
  })
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the PNG"))), "image/png")
  })
}

function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// The main chart surface; the brush draws its own nested <svg>, which is part of it.
function findChartSvg(container: HTMLElement): SVGSVGElement | null {
  return container.querySelector<SVGSVGElement>("svg.recharts-surface")
}

export async function downloadChartPng(container: HTMLElement, fileName: string): Promise<void> {
  const svg = findChartSvg(container)
  if (!svg) throw new Error("No chart to export")
  const { width, height } = svg.getBoundingClientRect()
  const scale = Math.max(MIN_SCALE, window.devicePixelRatio || 1)
  const svgUrl = URL.createObjectURL(new Blob([serialize(svg, width, height)], { type: "image/svg+xml;charset=utf-8" }))

  try {
    const image = await loadImage(svgUrl)
    const canvas = document.createElement("canvas")
    canvas.width = Math.round((width + PADDING * 2) * scale)
    canvas.height = Math.round((height + PADDING * 2) * scale)
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Canvas is not supported")
    context.scale(scale, scale)
    // Same background as the card, so light and dark mode both export legibly.
    context.fillStyle = getComputedStyle(container).backgroundColor || "#ffffff"
    if (context.fillStyle === "rgba(0, 0, 0, 0)") context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width + PADDING * 2, height + PADDING * 2)
    context.drawImage(image, PADDING, PADDING, width, height)
    downloadBlob(fileName, await toBlob(canvas))
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}
