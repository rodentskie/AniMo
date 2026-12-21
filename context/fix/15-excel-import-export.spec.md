# Fix UI 15 - Excel Import & Export

## Overview

The prototype supports **CSV and Excel** on the data page: "Upload CSV / Excel" (guide card 05) and a **Download Excel** button (screen 11). Today only CSV import exists ([spec 20](../features/20-dataset-import.spec.md)). This spec adds `.xlsx` import through the same validation and upsert pipeline, and an `.xlsx` download of the filtered records.

Tag: **API** (import action change + new dependency; no schema change). Ref: 2, 11, 26.

Depends on: 05 (data page toolbar), features/20 (CSV import).

## Requirements

### 1. Dependency

- **`exceljs`**: parses `.xlsx` on the server and writes it in the browser. Check the current API with Context7 before implementing. On the client, load it with a dynamic `import()` when the button is clicked, so it isn't in the page bundle.

### 2. Import

- [ImportCsvDialog.tsx](../../src/components/data/ImportCsvDialog.tsx) → rename to `ImportDatasetDialog.tsx`, titled "Import Dataset (CSV / Excel)". It accepts `.csv,.xlsx`.
- Action `importProductionCsv` → rename to **`importProductionDataset`** (same `FormData` input and same result type).
  - Detect the type by **extension and magic bytes**: `.xlsx` must start with `PK\x03\x04`, and CSV must not. Reject `.xls`, `.xlsm` and anything else.
  - `.xlsx`: read the **first worksheet**. Row 1 is the header. Use cached values for formula cells and stringify numbers without locale formatting. Turn rows into the same `{ line, cells }` records that [production-import.ts](../../src/lib/production-import.ts) already validates, so **headers, Zod rules and upsert logic are shared** with CSV.
  - The same limits apply (2 MB, same row cap). Empty sheet → "The file is empty".
- R2 key: `datasets/<yyyy>/<cuid>.xlsx` with content type `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. `DatasetUpload` is unchanged (`fileName` keeps the original name).
- Recent imports and the presigned download work as before for both types.
- IAM unchanged: `dataset:Import`.

### 3. Export

- A **Download Excel** button (outline, download icon) beside Download CSV in the data toolbar (spec 05).
- Exports the **currently filtered and sorted** rows: sheet "Production", columns Year · Location · Irrigation Status · Production (MT). Bold frozen header, number format `#,##0.00`, auto column widths.
- File name: `animo-production-<location>-<yyyy-mm-dd>.xlsx`. Client-side only, no server call.

### 4. Copy

- Guide card 05 "How to Import Datasets (CSV / Excel)" (spec 10), home module 2 description (spec 03) and tour step 5 (spec 20) mention Excel.
- Update [database-schema.md](../database-schema.md) § File Storage: `.xlsx` objects are allowed.

### Feature flag

- Set `excel` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] The same data imported as CSV and as XLSX gives identical inserted/updated counts.
- [ ] A renamed `.csv`→`.xlsx` (wrong magic bytes) is rejected.
- [ ] Row-level error messages show the correct sheet row numbers.
- [ ] The exported file opens in Excel/LibreOffice with correct numbers.

## Files

- **New:** `src/lib/xlsx-import.ts` (server-only), `src/lib/xlsx-export.ts` (client)
- **Changed:** `package.json`, `src/actions/production.ts`, `src/lib/production-import.ts`, `src/components/data/ImportCsvDialog.tsx` → `ImportDatasetDialog.tsx`, data toolbar, `src/types/dataset-import.ts`, `context/database-schema.md`
