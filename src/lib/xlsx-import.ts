import "server-only";
import ExcelJS, { type CellValue } from "exceljs";
import { INVALID_XLSX_ERROR, type DatasetRecord } from "@/lib/production-import";
import { MAX_XLSX_UNCOMPRESSED_BYTES } from "@/types/dataset-import";

const TOO_LARGE_ERROR = "The workbook is too large to import";

const EOCD_SIGNATURE = 0x06054b50;
const EOCD_SIZE = 22;
const MAX_COMMENT_SIZE = 0xffff;
const CENTRAL_ENTRY_SIGNATURE = 0x02014b50;
const CENTRAL_ENTRY_SIZE = 46;

// Sum of the uncompressed sizes in the zip's central directory, or null when it can't be read.
// Checked before parsing so a small upload can't expand into gigabytes in memory.
function uncompressedSize(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lowest = Math.max(0, bytes.length - EOCD_SIZE - MAX_COMMENT_SIZE);
  for (let eocd = bytes.length - EOCD_SIZE; eocd >= lowest; eocd--) {
    if (view.getUint32(eocd, true) !== EOCD_SIGNATURE) continue;
    const entries = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    let total = 0;
    for (let index = 0; index < entries; index++) {
      if (offset + CENTRAL_ENTRY_SIZE > bytes.length) return null;
      if (view.getUint32(offset, true) !== CENTRAL_ENTRY_SIGNATURE) return null;
      total += view.getUint32(offset + 24, true);
      const variableLength =
        view.getUint16(offset + 28, true) + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
      offset += CENTRAL_ENTRY_SIZE + variableLength;
    }
    return total;
  }
  return null;
}

// Excel keeps 15 significant digits; this drops float noise (e.g. 0.30000000000000004) from formula results.
// `String()` never adds thousands separators or locale formatting.
function numberText(value: number): string {
  return Number.isFinite(value) ? String(Number(value.toPrecision(15))) : "";
}

function cellText(value: CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return numberText(value);
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  // Formula cells: the value Excel cached when the file was saved (never recalculated here).
  if ("formula" in value || "sharedFormula" in value) return value.result === undefined ? "" : cellText(value.result);
  if ("richText" in value) return value.richText.map((run) => run.text).join("");
  if ("hyperlink" in value) return cellText(value.text as CellValue);
  if ("error" in value) return value.error;
  return "";
}

function readRows(sheet: ExcelJS.Worksheet): DatasetRecord[] {
  const records: DatasetRecord[] = [];
  sheet.eachRow((row, rowNumber) => {
    const cells: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, column) => {
      cells[column - 1] = cellText(cell.value);
    });
    const filled = Array.from(cells, (cell) => cell ?? "");
    if (filled.some((cell) => cell.trim() !== "")) records.push({ line: rowNumber, cells: filled });
  });
  return records;
}

// Reads the first worksheet into the same records the CSV reader produces; `line` is the sheet row number.
export async function readXlsxRecords(bytes: Uint8Array): Promise<DatasetRecord[] | { fileError: string }> {
  const size = uncompressedSize(bytes);
  if (size === null) return { fileError: INVALID_XLSX_ERROR };
  if (size > MAX_XLSX_UNCOMPRESSED_BYTES) return { fileError: TOO_LARGE_ERROR };

  const workbook = new ExcelJS.Workbook();
  try {
    // exceljs types `load()` as taking an ArrayBuffer-like Buffer; it hands the data to JSZip, which reads an ArrayBuffer.
    await workbook.xlsx.load(bytes.slice().buffer);
  } catch {
    return { fileError: INVALID_XLSX_ERROR };
  }
  const sheet = workbook.worksheets[0];
  return sheet ? readRows(sheet) : [];
}
