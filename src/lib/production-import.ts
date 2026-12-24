import Papa from "papaparse";
import {
  DATASET_FILE_TYPES,
  IMPORT_COLUMNS,
  MAX_IMPORT_ROWS,
  REQUIRED_IMPORT_COLUMNS,
  importRowSchema,
  type DatasetFileType,
  type ImportColumn,
  type ImportRow,
  type ImportRowError,
} from "@/types/dataset-import";
import type { LocationParts } from "@/types/location";
import type { Irrigation } from "@/types/production";

export interface ActiveLocation extends LocationParts {
  id: string;
}

export interface ExistingRecord {
  id: string;
  locationId: string;
  irrigation: Irrigation;
  year: number;
  production: { toFixed(digits: number): string };
}

export interface ImportDiff {
  created: ImportRow[];
  changed: { id: string; production: string }[];
  unchangedCount: number;
}

export type ValidationResult = { rows: ImportRow[]; errors: ImportRowError[] } | { fileError: string };

// One non-empty row of an imported file: its 1-based line (CSV) or sheet row (XLSX) and its cells as text.
export interface DatasetRecord {
  line: number;
  cells: string[];
}

const AMBIGUOUS = Symbol("ambiguous");

export const UNSUPPORTED_FILE_ERROR = "Choose a .csv or .xlsx file";
export const INVALID_XLSX_ERROR = "This file isn't a valid Excel (.xlsx) workbook";
// Every .xlsx is a zip archive, which starts with a local file header "PK\x03\x04".
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04];
const DATASET_TYPES = Object.keys(DATASET_FILE_TYPES) as DatasetFileType[];

function isZip(bytes: Uint8Array): boolean {
  return ZIP_MAGIC.every((byte, index) => bytes[index] === byte);
}

// The extension picks the type and the first bytes must agree, so a renamed file is rejected.
// .xls, .xlsm and other extensions are never accepted.
export function detectDatasetType(fileName: string, bytes: Uint8Array): { type: DatasetFileType } | { error: string } {
  const name = fileName.toLowerCase();
  const type = DATASET_TYPES.find((candidate) => name.endsWith(DATASET_FILE_TYPES[candidate].extension));
  if (!type) return { error: UNSUPPORTED_FILE_ERROR };
  if (type === "xlsx" && !isZip(bytes)) return { error: INVALID_XLSX_ERROR };
  if (type === "csv" && isZip(bytes)) return { error: "This file isn't a CSV file. Save it as .csv, or import it as .xlsx" };
  return { type };
}

function normalizePart(part: string | null | undefined): string {
  return (part ?? "").trim().toLowerCase();
}

function locationKey(location: LocationParts): string {
  return [location.province, location.municipality, location.barangay].map(normalizePart).join("\u0000");
}

// Case-insensitive lookup; two active locations differing only by case are flagged instead of guessed.
function buildLocationIndex(locations: ActiveLocation[]): Map<string, string | typeof AMBIGUOUS> {
  const index = new Map<string, string | typeof AMBIGUOUS>();
  for (const location of locations) {
    const key = locationKey(location);
    index.set(key, index.has(key) ? AMBIGUOUS : location.id);
  }
  return index;
}

// Line numbers assume no quoted field spans several lines, which is never valid in this format anyway.
function readCsv(text: string): { records: DatasetRecord[]; errors: ImportRowError[] } {
  const result = Papa.parse<string[]>(text.replace(/^﻿/, ""), { delimiter: ",", skipEmptyLines: false });
  const records = result.data
    .map((cells, index) => ({ line: index + 1, cells }))
    .filter((record) => record.cells.some((cell) => cell.trim() !== ""));
  const errors = result.errors
    .filter((error) => error.type === "Quotes")
    .map((error) => ({ row: (error.row ?? 0) + 1, message: `Malformed CSV: ${error.message}` }));
  return { records, errors };
}

function mapColumns(header: string[]): Map<ImportColumn, number> | { missing: string[] } {
  const names = header.map((name) => name.trim().toLowerCase());
  const columns = new Map<ImportColumn, number>();
  for (const column of IMPORT_COLUMNS) {
    const index = names.indexOf(column);
    if (index !== -1) columns.set(column, index);
  }
  const missing = REQUIRED_IMPORT_COLUMNS.filter((column) => !columns.has(column));
  return missing.length > 0 ? { missing } : columns;
}

function validateRecord(
  record: DatasetRecord,
  columns: Map<ImportColumn, number>,
  locations: Map<string, string | typeof AMBIGUOUS>,
): ImportRow | string {
  const raw = Object.fromEntries(
    [...columns].map(([column, index]) => [column, record.cells[index] ?? ""]),
  );
  const parsed = importRowSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Invalid row";

  const { province, municipality, barangay, year, irrigation, production } = parsed.data;
  const locationId = locations.get(locationKey({ province, municipality, barangay }));
  const label = [barangay, municipality, province].filter(Boolean).join(", ");
  if (locationId === undefined) return `Unknown or inactive location "${label}"`;
  if (locationId === AMBIGUOUS) return `Location "${label}" matches more than one location`;
  return { line: record.line, locationId, year, irrigation, production };
}

export function validateProductionCsv(text: string, activeLocations: ActiveLocation[]): ValidationResult {
  const { records, errors } = readCsv(text);
  return validateProductionRecords(records, activeLocations, errors);
}

// Shared by CSV and XLSX: the first record is the header, the rest are data rows.
export function validateProductionRecords(
  records: DatasetRecord[],
  activeLocations: ActiveLocation[],
  errors: ImportRowError[] = [],
): ValidationResult {
  const [header, ...dataRecords] = records;
  if (!header) return { fileError: "The file is empty" };
  if (dataRecords.length === 0) return { fileError: "The file has no data rows" };
  if (dataRecords.length > MAX_IMPORT_ROWS) {
    return { fileError: `The file has more than ${MAX_IMPORT_ROWS.toLocaleString("en-US")} data rows` };
  }

  const columns = mapColumns(header.cells);
  if ("missing" in columns) {
    return { rows: [], errors: [{ row: header.line, message: `Missing column: ${columns.missing.join(", ")}` }] };
  }

  const locations = buildLocationIndex(activeLocations);
  const seen = new Map<string, number>();
  const rows: ImportRow[] = [];
  for (const record of dataRecords) {
    const result = validateRecord(record, columns, locations);
    if (typeof result === "string") {
      errors.push({ row: record.line, message: result });
      continue;
    }
    const key = `${result.locationId}|${result.irrigation}|${result.year}`;
    const firstLine = seen.get(key);
    if (firstLine !== undefined) {
      errors.push({ row: record.line, message: `Duplicate of row ${firstLine} (same location, irrigation and year)` });
      continue;
    }
    seen.set(key, record.line);
    rows.push(result);
  }
  return { rows, errors: errors.sort((a, b) => a.row - b.row) };
}

export function diffProductionRows(rows: ImportRow[], existing: ExistingRecord[]): ImportDiff {
  const byKey = new Map(existing.map((record) => [`${record.locationId}|${record.irrigation}|${record.year}`, record]));
  const diff: ImportDiff = { created: [], changed: [], unchangedCount: 0 };
  for (const row of rows) {
    const current = byKey.get(`${row.locationId}|${row.irrigation}|${row.year}`);
    // Validated to 2 decimals, so toFixed(2) is exact on both sides.
    const production = row.production.toFixed(2);
    if (!current) diff.created.push(row);
    else if (current.production.toFixed(2) !== production) diff.changed.push({ id: current.id, production });
    else diff.unchangedCount += 1;
  }
  return diff;
}
