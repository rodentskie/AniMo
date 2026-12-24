import { z } from "zod";
import { locationSchema } from "@/types/location";
import { IRRIGATION_STATUSES, productionRecordSchema, productionSchema, type Irrigation } from "@/types/production";

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 20_000;
export const MAX_REPORTED_ERRORS = 50;
export const MAX_FILE_NAME_LENGTH = 255;
export const IMPORT_TEMPLATE_PATH = "/templates/production-records.csv";
// Uncompressed size cap for an .xlsx (a zip), checked before the workbook is parsed.
export const MAX_XLSX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;

export const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const DATASET_FILE_TYPES = {
  csv: { extension: ".csv", contentType: "text/csv" },
  xlsx: { extension: ".xlsx", contentType: XLSX_CONTENT_TYPE },
} as const;
export type DatasetFileType = keyof typeof DATASET_FILE_TYPES;

export const IMPORT_COLUMNS = ["province", "municipality", "barangay", "year", "irrigation", "production"] as const;
export const REQUIRED_IMPORT_COLUMNS = ["province", "year", "irrigation", "production"] as const;
export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

// "Irrigated", "non-irrigated", " NON_IRRIGATED " → enum value.
function normalizeIrrigation(value: unknown): unknown {
  return typeof value === "string" ? value.trim().toUpperCase().replace(/[\s-]+/g, "_") : value;
}

// Only strips well-formed thousands separators, so "1,5" stays invalid instead of becoming 15.
function stripThousands(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed) ? trimmed.replace(/,/g, "") : trimmed;
}

export const importRowSchema = productionRecordSchema.omit({ locationId: true }).extend({
  province: locationSchema.shape.province,
  municipality: locationSchema.shape.municipality,
  barangay: locationSchema.shape.barangay,
  irrigation: z.preprocess(
    normalizeIrrigation,
    z.enum(IRRIGATION_STATUSES, { error: "Irrigation must be Irrigated or Non-Irrigated" }),
  ),
  production: z.preprocess(stripThousands, productionSchema),
});

export type ImportRowData = z.output<typeof importRowSchema>;

export interface ImportRow {
  line: number;
  locationId: string;
  year: number;
  irrigation: Irrigation;
  production: number;
}

export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportSummary {
  uploadId: string;
  rowCount: number;
  insertedCount: number;
  updatedCount: number;
  unchangedCount: number;
}

export type ImportDatasetResult =
  | { success: true; data: ImportSummary; error?: undefined }
  | { success: false; error: string; data?: { errors: ImportRowError[] } };

export interface DatasetUploadRow {
  id: string;
  fileName: string;
  uploadedBy: string;
  createdAt: Date;
  rowCount: number;
  insertedCount: number;
  updatedCount: number;
}
