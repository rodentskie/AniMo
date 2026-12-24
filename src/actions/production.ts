"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { withAuditUser } from "@/lib/audit";
import { authorize, can, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import {
  detectDatasetType,
  diffProductionRows,
  validateProductionCsv,
  validateProductionRecords,
  type ActiveLocation,
  type ImportDiff,
  type ValidationResult,
} from "@/lib/production-import";
import { deleteObject, getDownloadUrl, putObject } from "@/lib/r2";
import { readXlsxRecords } from "@/lib/xlsx-import";
import {
  DATASET_FILE_TYPES,
  MAX_FILE_NAME_LENGTH,
  MAX_IMPORT_BYTES,
  MAX_REPORTED_ERRORS,
  type DatasetFileType,
  type ImportDatasetResult,
  type ImportRow,
} from "@/types/dataset-import";
import type { ActionResult } from "@/types/location";
import {
  productionRecordIdSchema,
  productionRecordSchema,
  type ProductionRecordInput,
  type SaveProductionResult,
} from "@/types/production";

const DATA_PATH = "/data";
const INACTIVE_LOCATION_ERROR = "Select an active province";
const NOT_FOUND_ERROR = "Record not found";
const UPLOAD_NOT_FOUND_ERROR = "Import not found";
const GENERIC_ERROR = "Something went wrong. Please try again.";
const IMPORT_TIMEOUT_MS = 60_000;
const CREATE_CHUNK_SIZE = 1000; // 4 params per row, well under Postgres' 65,535 limit
const UPDATE_CHUNK_SIZE = 500;

class ProductionActionError extends Error {}

function toErrorMessage(error: unknown): string {
  if (error instanceof ProductionActionError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NOT_FOUND_ERROR;
  console.error(error);
  return GENERIC_ERROR;
}

export async function saveProductionRecord(
  input: ProductionRecordInput,
): Promise<ActionResult<SaveProductionResult>> {
  const user = await authorize("dataset:Create");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = productionRecordSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { locationId, year, irrigation, production } = parsed.data;
  const key = { locationId, irrigation, year };

  try {
    const data = await withAuditUser(user.id, async (tx) => {
      const location = await tx.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } });
      if (!location) throw new ProductionActionError(INACTIVE_LOCATION_ERROR);

      const existing = await tx.productionRecord.findUnique({
        where: { locationId_irrigation_year: key },
        select: { id: true },
      });
      if (existing && !can(user, "dataset:Update")) throw new ProductionActionError(PERMISSION_DENIED_ERROR);

      // Validated to 2 decimals, so toFixed(2) is exact and avoids float noise in the Decimal column.
      const value = production.toFixed(2);
      const record = await tx.productionRecord.upsert({
        where: { locationId_irrigation_year: key },
        create: { ...key, production: value },
        update: { production: value },
        select: { id: true },
      });
      return { id: record.id, status: existing ? "updated" : "created" } satisfies SaveProductionResult;
    });

    revalidatePath(DATA_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

export async function deleteProductionRecord(id: string): Promise<ActionResult<{ id: string }>> {
  const user = await authorize("dataset:Delete");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = productionRecordIdSchema.safeParse(id);
  if (!parsed.success) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const data = await withAuditUser(user.id, (tx) =>
      tx.productionRecord.delete({ where: { id: parsed.data }, select: { id: true } }),
    );
    revalidatePath(DATA_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function checkImportFile(file: FormDataEntryValue | null): file is File {
  return file instanceof File && file.size > 0;
}

function importFileError(file: File): string | null {
  if (file.name.length > MAX_FILE_NAME_LENGTH) return `File name must be at most ${MAX_FILE_NAME_LENGTH} characters`;
  if (file.size > MAX_IMPORT_BYTES) return "The file must be 2 MB or smaller";
  return null;
}

async function loadImportDiff(rows: ImportRow[]): Promise<ImportDiff> {
  const locationIds = [...new Set(rows.map((row) => row.locationId))];
  const existing = await prisma.productionRecord.findMany({
    where: { locationId: { in: locationIds } },
    select: { id: true, locationId: true, irrigation: true, year: true, production: true },
  });
  return diffProductionRows(rows, existing);
}

async function validateImportFile(
  type: DatasetFileType,
  bytes: Uint8Array,
  locations: ActiveLocation[],
): Promise<ValidationResult> {
  if (type === "csv") return validateProductionCsv(new TextDecoder().decode(bytes), locations);
  const records = await readXlsxRecords(bytes);
  return "fileError" in records ? records : validateProductionRecords(records, locations);
}

interface ImportWrite {
  userId: string;
  objectKey: string;
  file: File;
  rowCount: number;
  diff: ImportDiff;
}

// Changed rows are updated with one `UPDATE ... FROM (VALUES ...)` per chunk instead of one query per row,
// so a full 20,000-row import stays well inside the transaction timeout. The audit trigger fires per row either way.
function writeImport({ userId, objectKey, file, rowCount, diff }: ImportWrite) {
  return withAuditUser(
    userId,
    async (tx) => {
      for (const rows of chunk(diff.created, CREATE_CHUNK_SIZE)) {
        await tx.productionRecord.createMany({
          data: rows.map(({ locationId, year, irrigation, production }) => ({
            locationId,
            year,
            irrigation,
            production: production.toFixed(2),
          })),
        });
      }
      for (const rows of chunk(diff.changed, UPDATE_CHUNK_SIZE)) {
        const values = Prisma.join(rows.map((row) => Prisma.sql`(${row.id}, ${row.production})`));
        await tx.$executeRaw`
          UPDATE "production_records" AS p
          SET "production" = v.production::numeric, "updatedAt" = now()
          FROM (VALUES ${values}) AS v(id, production)
          WHERE p."id" = v.id`;
      }
      return tx.datasetUpload.create({
        data: {
          objectKey,
          fileName: file.name,
          sizeBytes: file.size,
          rowCount,
          insertedCount: diff.created.length,
          updatedCount: diff.changed.length,
          uploadedById: userId,
        },
        select: { id: true },
      });
    },
    { timeout: IMPORT_TIMEOUT_MS },
  );
}

interface StoredFile {
  type: DatasetFileType;
  bytes: Uint8Array;
}

async function storeAndWrite(write: Omit<ImportWrite, "objectKey">, { type, bytes }: StoredFile) {
  const { extension, contentType } = DATASET_FILE_TYPES[type];
  const objectKey = `datasets/${new Date().getUTCFullYear()}/${randomUUID()}${extension}`;
  await putObject(objectKey, bytes, contentType);
  try {
    return await writeImport({ ...write, objectKey });
  } catch (error) {
    await deleteObject(objectKey).catch((cleanupError) => console.error("R2 cleanup failed", objectKey, cleanupError));
    throw error;
  }
}

export async function importProductionDataset(formData: FormData): Promise<ImportDatasetResult> {
  const user = await authorize("dataset:Import");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const file = formData.get("file");
  if (!checkImportFile(file)) return { success: false, error: "Choose a CSV or Excel file to import" };
  const fileError = importFileError(file);
  if (fileError) return { success: false, error: fileError };

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = detectDatasetType(file.name, bytes);
    if ("error" in detected) return { success: false, error: detected.error };

    const locations = await prisma.location.findMany({
      where: { isActive: true },
      select: { id: true, province: true, municipality: true, barangay: true },
    });
    const validation = await validateImportFile(detected.type, bytes, locations);
    if ("fileError" in validation) return { success: false, error: validation.fileError };
    const { rows, errors } = validation;
    if (errors.length > 0) {
      const error = `${errors.length} ${errors.length === 1 ? "row has" : "rows have"} errors`;
      return { success: false, error, data: { errors: errors.slice(0, MAX_REPORTED_ERRORS) } };
    }

    const diff = await loadImportDiff(rows);
    if (diff.changed.length > 0 && !can(user, "dataset:Update")) {
      return { success: false, error: `${PERMISSION_DENIED_ERROR}: ${diff.changed.length} rows would update existing records` };
    }

    const upload = await storeAndWrite(
      { userId: user.id, file, rowCount: rows.length, diff },
      { type: detected.type, bytes },
    );
    revalidatePath(DATA_PATH);
    const summary = {
      uploadId: upload.id,
      rowCount: rows.length,
      insertedCount: diff.created.length,
      updatedCount: diff.changed.length,
      unchangedCount: diff.unchangedCount,
    };
    return { success: true, data: summary };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

export async function getDatasetUploadUrl(uploadId: string): Promise<ActionResult<{ url: string }>> {
  const user = await authorize("dataset:Read");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = productionRecordIdSchema.safeParse(uploadId);
  if (!parsed.success) return { success: false, error: UPLOAD_NOT_FOUND_ERROR };

  try {
    const upload = await prisma.datasetUpload.findUnique({
      where: { id: parsed.data },
      select: { objectKey: true, fileName: true },
    });
    if (!upload) return { success: false, error: UPLOAD_NOT_FOUND_ERROR };
    return { success: true, data: { url: await getDownloadUrl(upload.objectKey, upload.fileName) } };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}
