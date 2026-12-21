# Fix UI 16 - PDF Report Download

## Overview

The prototype's Report Generator has **Download as PDF** (screens 15, 33). Spec 09 only offers Print (and "Save as PDF" from the print dialog). This spec adds a direct PDF download of the report card. It is generated **in the browser**, so there is no server change.

Tag: **UI + new dependencies** (no API or schema change). Ref: 3, 15, 33.

Depends on: 09 (report generator).

## Requirements

### 1. Dependencies

- **`jspdf`**: builds the PDF.
- **`html-to-image`**: rasterizes each report section to PNG. Don't use `html2canvas`: it can't parse modern CSS color functions that Chakra v3 may emit.
- Check both APIs with Context7 before implementing. Load them with `import()` on click.

### 2. Generation (`src/lib/report-pdf.ts`, client)

- Input: the report card element. Each top-level section has `data-pdf-section`.
- Page: **A4 portrait**, 12 mm margins.
- Rasterize each section at `pixelRatio: 2` on a white background (force light colors while capturing, even in dark mode), then place sections top to bottom. If a section doesn't fit on the rest of the page, start a new page. If a section is taller than a full page, scale it down to fit.
- Footer on every page: "AniMo Analytical Report · ‹location› · ‹series› · page N of M".
- File name: `animo-report-<location-slug>-<series>-<yyyy-mm-dd>.pdf`.

### 3. UI

- A **Download as PDF** button (solid forest, file icon) as the first action in the report header card. Order: Download as PDF · Export as CSV · Print Report.
- While generating: a spinner + disabled button. On failure: an error toast ("Couldn't create the PDF. Try Print → Save as PDF.").
- The header description becomes "Download the complete statistical report as PDF, export raw and estimated figures as CSV, or print directly."

### 4. Copy

- Home module 6 is renamed **Downloadable Reports** ("… as PDF or CSV"), along with the dropdown subtitle "PDF, CSV, and printable reports" (spec 02), guide card 10 and tour step 9.

### Feature flag

- Set `pdf` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] The PDF contains every report section with sharp charts and readable tables, and nothing is split mid-section.
- [ ] Works in Chrome, Firefox and Safari. It works in dark mode (the PDF is always light).
- [ ] The libraries aren't in the initial JS bundle of `/reports`.

## Files

- **New:** `src/lib/report-pdf.ts`, `src/components/reports/DownloadPdfButton.tsx`
- **Changed:** `package.json`, report components (`data-pdf-section`), copy files from specs 02, 03, 10, 20
