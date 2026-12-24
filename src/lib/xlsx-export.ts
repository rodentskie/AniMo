import { downloadBlob } from "@/lib/csv-export"
import { XLSX_CONTENT_TYPE } from "@/types/dataset-import"

export type XlsxCell = string | number

export interface XlsxColumn {
  header: string
  // Excel number format, e.g. "#,##0.00"; numbers without one keep the General format.
  numFmt?: string
}

export interface XlsxSheet {
  name: string
  columns: XlsxColumn[]
  rows: XlsxCell[][]
}

const MIN_COLUMN_WIDTH = 8
const MAX_COLUMN_WIDTH = 60
const COLUMN_PADDING = 2

const TWO_DECIMALS = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Approximate display length: "#,##0.00" numbers are measured as they will be shown.
function displayLength(value: XlsxCell, numFmt?: string): number {
  if (typeof value === "number" && numFmt === "#,##0.00") return TWO_DECIMALS.format(value).length
  return String(value).length
}

function columnWidth(sheet: XlsxSheet, index: number): number {
  const column = sheet.columns[index]
  const longest = sheet.rows.reduce(
    (max, row) => Math.max(max, displayLength(row[index] ?? "", column.numFmt)),
    column.header.length,
  )
  return Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, longest + COLUMN_PADDING))
}

// Browser only. exceljs is loaded on demand so it stays out of the page bundle.
// Strings are written as text cells, never formulas, so values such as "=HYPERLINK(…)" are not run.
export async function downloadXlsx(fileName: string, sheet: XlsxSheet): Promise<void> {
  const { default: ExcelJS } = await import("exceljs")
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet(sheet.name, { views: [{ state: "frozen", ySplit: 1 }] })
  worksheet.columns = sheet.columns.map((column, index) => ({
    header: column.header,
    width: columnWidth(sheet, index),
    style: column.numFmt ? { numFmt: column.numFmt } : {},
  }))
  worksheet.getRow(1).font = { bold: true }
  worksheet.addRows(sheet.rows)

  const buffer = await workbook.xlsx.writeBuffer()
  downloadBlob(fileName, new Blob([buffer], { type: XLSX_CONTENT_TYPE }))
}
