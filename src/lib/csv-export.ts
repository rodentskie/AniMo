import Papa from "papaparse"

// Byte order mark so Excel reads the file as UTF-8 (e.g. "ñ" in place names).
const UTF8_BOM = "\uFEFF"

export type CsvCell = string | number | null

// `escapeFormulae` stops spreadsheet apps from running cells such as "=HYPERLINK(…)".
export function toCsv(header: string[], rows: CsvCell[][]): string {
  return Papa.unparse({ fields: header, data: rows }, { escapeFormulae: true, newline: "\r\n" })
}

// "Ladol, Alabel, Sarangani" → "ladol-alabel-sarangani"
export function toFileSlug(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "export"
  )
}

// Local date as yyyy-mm-dd, so the file name matches the user's calendar day.
export function todayStamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Browser only: saves the CSV through a temporary object URL.
export function downloadCsv(fileName: string, csv: string): void {
  downloadBlob(fileName, new Blob([UTF8_BOM + csv], { type: "text/csv;charset=utf-8" }))
}

// Browser only: saves any generated file through a temporary object URL.
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoking in the same tick can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
