# Fix UI 05 - Data Page Restyle

## Overview

Give `/data` the prototype's look: a breadcrumb header, a filter/sort toolbar, a paginated records table and a CSV download. All filtering, sorting and exporting is done client-side on the rows the page already loads. Saving, importing and deleting are unchanged.

Tag: **UI**. Ref: 11 (seen behind the tour overlay).

Depends on: 01 (theme).

## Requirements

### 1. Page header

- Breadcrumb "Home / Rice Production Data".
- Title "Historical Rice Production Data" and the subtitle "Inspect, search, sort, and export annual metric-ton records."
- The existing admin actions (add record form, **Import CSV** dialog) keep their IAM checks. The prototype's **Claim Admin Access** button is **not** built ([overview](00-ui-enhancement-overview.spec.md) #12).

### 2. Toolbar card

Inside [ProductionRecordsTable.tsx](../../src/components/data/ProductionRecordsTable.tsx), or a new `RecordsToolbar.tsx`:

- A search input with a magnifier icon. It matches the location label and the year.
- An Irrigation select: All / Irrigated / Non-irrigated.
- A sort toggle `⇅` + sort select: Year (Newest First) · Year (Oldest First) · Production (High→Low) · Production (Low→High).
- **Download CSV** (outline, download icon). It exports the **currently filtered and sorted** rows (`year,location,irrigation,production_mt`) through a client-side Blob. File name: `animo-production-<location>-<yyyy-mm-dd>.csv`.
- "Download Excel" and `.xlsx` import are added in [spec 15](15-excel-import-export.spec.md).
- The location selector stays as it is today (the page loads one location's records).

### 3. Records table

- Header row: "Showing X of Y matching records" (monospace, muted) at the left; **Rows per page** select (15 / 30 / 50) at the right.
- Columns: **Year** (bold) · **Location** · **Production (Metric Tons)** (right-aligned, monospace, thousands separators) · **Irrigation Status** · **Actions** (existing row actions).
- Pagination under the table (Chakra `Pagination`). Changing a filter resets to page 1.
- Empty state: "No records match your filters."

### 4. Other cards

- [HistoricalDataForm](../../src/components/data/HistoricalDataForm.tsx), [HistoricalProductionChart](../../src/components/data/HistoricalProductionChart.tsx), [RecentImportsTable](../../src/components/data/RecentImportsTable.tsx), [ReadOnlyDataCard](../../src/components/data/ReadOnlyDataCard.tsx): new card style and chart colors from tokens (irrigated = forest, non-irrigated = gold). No behavior change.

## Acceptance

- [ ] Search, filter, sort and pagination work together. Counts are correct.
- [ ] The CSV contains exactly the filtered rows and opens correctly in a spreadsheet.
- [ ] Save, import, delete and download-upload still work for Admin/Analyst and stay hidden for Viewer.

## Files

- **New (optional):** `src/components/data/RecordsToolbar.tsx`, `src/lib/csv-export.ts` (shared Blob/CSV helper, reused by specs 07 and 09)
- **Changed:** `src/app/data/page.tsx`, `src/components/data/*` (style only, plus the client-side table features)
