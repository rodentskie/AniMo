# Fix UI 08 - Dashboard Page

## Overview

A new `/dashboard` page with filtered summary KPIs and charts. The prototype only describes it (tour step 2 and guide card 02: "Province, Start Year, End Year, Irrigation Status → Apply Filters → six KPI cards and four charts"). There's no screenshot of the page itself, so this is the minimal version that matches that copy, built from spec 07's chart components.

Tag: **READ**. Ref: 8, 25.

Depends on: 01 (theme), 07 (chart components).

## Requirements

### 1. Access & data

- `requirePermission("dashboard:Read")` (it already exists in the seeded policies).
- Filters come from URL search params: `locationId` (optional = all active), `from`, `to`, `irrigation` (`ALL` | `IRRIGATED` | `NON_IRRIGATED`). Validate them with Zod and fall back to defaults when they're invalid.
- The server component queries `production_records` with those filters (one query) and computes the KPIs in `src/lib/dashboard.ts`.

### 2. Layout

- Breadcrumb "Home / Dashboard". Title "Interactive Dashboard" and a subtitle.
- **Filter card:** Location select (incl. "All locations"), Start Year, End Year, Irrigation Status, then the **Apply Filters** button (forest) and **Reset** (ghost). Applying updates the URL (`router.push`); the page re-renders on the server.
- **KPI cards** (3×2 on `lg`, 2 columns on `md`, 1 on mobile; muted label, big monospace value, small muted caption):

  | KPI                | Definition                                           |
  | ------------------ | ---------------------------------------------------- |
  | Latest Output      | Total for the latest year in range (MT, with year)   |
  | Total Production   | Sum over the range (MT)                              |
  | Average Annual     | Average of the yearly totals (MT)                    |
  | Peak Year          | Year with the highest total + value                  |
  | Irrigated Share    | Irrigated ÷ total over the range (%)                 |
  | Records            | Number of records in range                           |

- **Charts** (from spec 07, data passed from the server): Production Trend · Irrigation Status Comparison · Annual Production Changes · Location Comparison (only when "All locations" is selected; otherwise Historical vs. Estimated for the chosen location).
- Empty state when the filters match no records.

### 3. Links in

- Enable "Dashboard" in the nav and the "Explore Dashboard" / "Open in Dashboard" buttons from specs 03 and 04, with `locationId` passed through.

## Acceptance

- [ ] The KPIs are correct for a hand-checked filter combination.
- [ ] Bad params don't crash the page (defaults are used).
- [ ] The page works for Viewer (read-only role).

## Files

- **New:** `src/app/dashboard/page.tsx`, `src/lib/dashboard.ts`, `src/types/dashboard.ts`, `src/components/dashboard/{DashboardFilters,KpiCard}.tsx`
- **Changed:** `src/lib/nav.ts`, `src/components/home/{Hero,StudyLocations,ModuleGrid}.tsx` (links)
