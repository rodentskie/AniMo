const THOUSANDS_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
const FULL_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

// Y-axis ticks, e.g. 650000 → "650k".
export function formatThousands(value: number): string {
  return Math.abs(value) >= 1000 ? `${THOUSANDS_FORMAT.format(value / 1000)}k` : THOUSANDS_FORMAT.format(value)
}

// Tooltips, e.g. 650000 → "650,000 MT".
export function formatMt(value: number): string {
  return `${FULL_FORMAT.format(value)} MT`
}

export function formatSignedMt(value: number): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatMt(Math.abs(value))}`
}

export function formatTooltipValue(value: unknown): string {
  return typeof value === "number" ? formatMt(value) : String(value)
}
