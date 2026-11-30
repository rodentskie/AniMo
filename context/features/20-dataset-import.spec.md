# 20 - Dataset Import (CSV + R2)

## Overview

Let users import historical production data, such as the 1987–2026 series, from a CSV file instead of typing each year into the form from spec 08.

- The **raw file** is stored in **Cloudflare R2** as a record of what was imported.
- The **parsed rows** are upserted into `production_records`. ARIMA and the charts keep reading from Postgres.
- A new `dataset_uploads` table links each import to its R2 object.

Depends on: 07 (locations), 08 (`/data` page, production Zod schema), 05 (`withAuditUser`).

## Requirements

### 1. Dependencies and environment

| Package              | Type       | Why                       |
| -------------------- | ---------- | ------------------------- |
| `@aws-sdk/client-s3` | dependency | R2 is S3-compatible       |
| `@aws-sdk/s3-request-presigner` | dependency | Short-lived download links |
| `papaparse`          | dependency | CSV parsing (quoted values, BOM, line endings) |
| `@types/papaparse`   | devDependency |                        |

Add to `.env` and `.env.example`:

```env
R2_ACCOUNT_ID="your-cloudflare-account-id"
R2_ACCESS_KEY_ID="r2-access-key-id"
R2_SECRET_ACCESS_KEY="r2-secret-access-key"
R2_BUCKET="animo-datasets"
```

- The bucket is **private** (no public access, no custom domain). The R2 API token is scoped to this bucket with Object Read & Write.
- In `next.config.ts`, set `experimental.serverActions.bodySizeLimit: "3mb"`. The default is 1 MB, and multipart overhead needs room above the 2 MB file limit.

### 2. Schema: `DatasetUpload` → `dataset_uploads`

```prisma
model DatasetUpload {
  id            String   @id @default(cuid())
  objectKey     String   @unique // R2 key, e.g. "datasets/2026/<cuid>.csv"
  fileName      String   // original name, max 255
  sizeBytes     Int
  rowCount      Int
  insertedCount Int
  updatedCount  Int
  uploadedById  String
  createdAt     DateTime @default(now())

  uploadedBy User @relation(fields: [uploadedById], references: [id], onDelete: Restrict)

  @@index([createdAt])
  @@map("dataset_uploads")
}
```

- Add `datasetUploads DatasetUpload[]` to `User`.
- Create with `prisma migrate dev --name add_dataset_uploads`.
- **Not audited.** Rows are never edited and already have `uploadedById`, the same reasoning as `predictions` and `feedback`. The `production_records` writes are still audited by the existing trigger.
- Update [database-schema.md](../database-schema.md): add the model, add it to the overview table and ERD (`users ──< dataset_uploads`), list it under **Not audited**, and add a short **File Storage (R2)** section.

### 3. R2 client: `src/lib/r2.ts` (`server-only`)

- Validate the four env vars with Zod when the module loads, and fail fast with a clear message.
- One `S3Client` with `region: "auto"` and `endpoint: https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`.
- Export `putObject(key, body, contentType)`, `deleteObject(key)` and `getDownloadUrl(key, fileName)`. The download URL is a presigned `GetObject` that expires after 5 minutes and sets `ResponseContentDisposition: attachment; filename="..."`.
- Never expose credentials or the endpoint to client components.

### 4. CSV format

Header row required. Column names are matched case-insensitively and trimmed:

| Column         | Required | Notes                                                      |
| -------------- | -------- | ---------------------------------------------------------- |
| `province`     | yes      | Matched against an **active** location                     |
| `municipality` | no       | Empty = `null`                                             |
| `barangay`     | no       | Empty = `null`                                             |
| `year`         | yes      | Same rule as spec 08 (integer, 1900 to the current year)   |
| `irrigation`   | yes      | `IRRIGATED` / `NON_IRRIGATED`, also `Irrigated` / `Non-Irrigated` |
| `production`   | yes      | MT. Thousands separators (`150,000`) are stripped before validation |

- Add a template at `public/templates/production-records.csv` with the header and two example rows.
- Strip a UTF-8 BOM (from Excel exports) and skip empty lines.

### 5. Server Action: `importProductionCsv(formData)` in `src/actions/production.ts`

Steps, in order. Nothing is written until the whole file is valid.

1. `authorize("dataset:Import")`.
2. **File checks:** a `File` is present, it's at most **2 MB**, has a `.csv` extension, and has at most **20,000** data rows.
3. **Parse and validate each row** with the production Zod schema from `src/types/production.ts` (spec 08), extended with the location columns.
   - Resolve the location by `(province, municipality, barangay)`, trimmed and compared case-insensitively against active locations loaded **once**, not per row.
   - Reject duplicate `(location, irrigation, year)` keys within the file.
   - Collect errors as `{ row, message }`, where `row` is the line number in the file. If any row fails, return `{ success: false, error: "N rows have errors", data: { errors } }`, capped at the first 50 errors.
4. **Diff against the database:** load existing records for the affected locations once, then split the rows into **new** rows, **changed** rows (different `production`) and **unchanged** rows (skipped).
   - If there are changed rows, also require `dataset:Update`.
5. **Upload the raw file to R2** with key `datasets/<yyyy>/<cuid>.csv` and `ContentType: text/csv`.
6. **Write inside `withAuditUser`:**
   - `createMany` for the new rows.
   - `update` the changed rows by their unique key, in chunks of 500.
   - Create the `DatasetUpload` row with the counts.
7. If step 6 throws, call `deleteObject(key)` as best-effort cleanup, then return the error.
8. `revalidatePath("/data")`. Return `{ success: true, data: { uploadId, rowCount, insertedCount, updatedCount, unchangedCount } }`.

**Transaction timeout:** add an optional third parameter `options?: { timeout?: number }` to `withAuditUser` and pass it through to `prisma.$transaction`. The import uses `timeout: 60_000`; existing callers don't change.

### 6. Server Action: `getDatasetUploadUrl(uploadId)`

- `authorize("dataset:Read")`, look up the upload, and return the presigned download URL.

### 7. UI on `/data`

- An **Import CSV** button next to the form header, shown only if `can(user, "dataset:Import")`.
- It opens a Chakra `Dialog` with:
  - the Chakra `FileUpload` snippet (accept `.csv`, one file, max 2 MB)
  - a "Download template" link
  - an **Import** button with a loading state
- **On success:** close the dialog and toast "Imported N rows (X new, Y updated, Z unchanged)".
- **On validation errors:** keep the dialog open and list the errors as "Row 14: year must be 2026 or earlier". Nothing is saved.
- **Recent imports** (below the records table, `dataset:Read`): the last 10 uploads with file name, uploader, date, the row counts, and a **Download** button that calls `getDatasetUploadUrl`.

## Out of Scope

- Creating unknown locations during import. Unknown locations are row errors; add them first in `/settings/locations`.
- Excel (`.xlsx`) files
- Direct browser-to-R2 uploads with presigned PUT URLs. Not needed at 2 MB.
- Deleting an upload, or rolling back the rows it wrote
- Detecting re-imports of the same file. Re-importing is harmless because the rows are upserted.
- Background or queued imports

## Acceptance Criteria

- [ ] Importing a valid CSV creates the `production_records` rows, stores the file in R2, creates a `dataset_uploads` row, and shows the counts toast
- [ ] Importing the same file again reports 0 new, 0 updated, N unchanged
- [ ] Changing one value and re-importing reports 1 updated, and the `audit_logs` row has `changedById`
- [ ] A file with a bad row (unknown province, future year, negative production or duplicate key) shows the row errors; no rows, R2 object or upload row is created
- [ ] A file over 2 MB or not ending in `.csv` is rejected before parsing
- [ ] A Viewer doesn't see the Import button, and calling the action directly returns the permission error
- [ ] Download on a recent import returns the original file through a link that expires
- [ ] R2 credentials don't appear in any client bundle (`grep` the `.next/static` output)
- [ ] `npx prisma migrate status` is in sync; `npm run lint` and `npm run build` pass

## References

- Cloudflare R2 with AWS SDK v3: `region: "auto"`, account endpoint (Context7, `/websites/developers_cloudflare_r2`)
- Server Actions `bodySizeLimit`: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/serverActions.md`
