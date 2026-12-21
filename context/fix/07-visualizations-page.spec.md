# Fix UI 07 - Visualizations Page

## Overview

A new `/visualizations` page with five interactive charts over existing data. It has shared filters, Line/Area toggles, a zoom slider, and PNG/CSV export for every chart. The chart components are shared, so specs 08 (Dashboard) and 09 (Reports) reuse them.

Tag: **UI** + **READ**. Ref: 14, 17–22.

Depends on: 01 (theme), 02 (nav link). Reuses the CSV helper from 05.

## Requirements

### 1. Data (server component)

`src/app/visualizations/page.tsx`. Requires `dashboard:Read` (`requirePermission`).

- One query: every `production_records` row for active locations → `{ locationId, locationLabel, year, irrigation, production: number }`.
- One query: the **latest `Prediction`** per (location, irrigation) with its points and model `p,d,q`. Nothing new is run.
- Pass both to a client component. Every filter is applied client-side.

### 2. Page header & filters (screen 17)

- Breadcrumb "Home / Data Visualization". Title "Interactive Data Visualizations" and a subtitle ("Hover over data points for exact values, drag chart sliders to zoom, toggle chart formats, and export PNG graphics or CSV chart data.").
- **Reset Chart View** (outline, ↻) at top-right: resets filters, zoom and chart type.
- Filter card:
  - **Select Locations:** toggle chips, one per active location (forest solid = on, outline = off). At least one stays on.
  - **Irrigation Status:** All (Irrigated + Non-irrigated) / Irrigated / Non-irrigated. "All" is a **display sum** only; it isn't modelled.
  - **From Year / To Year:** number inputs, limited to the data range.
- Filter state lives in a zustand store (`src/stores/visualizations.ts`).

### 3. Shared chart card

`src/components/charts/ChartCard.tsx`: a numbered title ("1. …"), a muted subtitle (axes / context), a top-right action slot, and the chart body.

`src/components/charts/ChartExportButtons.tsx`: **PNG** (serializes the chart SVG → canvas → download) and **CSV** (the chart's data rows via the CSV helper). File name: `animo-<chart-slug>-<yyyy-mm-dd>.<ext>`.

### 4. Charts (Recharts / `@chakra-ui/charts`)

| # | Title                              | Screens | Spec |
| - | ---------------------------------- | ------- | ---- |
| 1 | Historical Rice Production Trend   | 17, 18  | Total per year for the selected locations + irrigation. A **Line \| Area** segmented toggle. Forest line with dots. A Recharts `<Brush>` zoom slider under the x-axis. Legend "Historical Rice Production (MT)". |
| 2 | Historical vs. Estimated Production | 18, 19 | For **one** location + one irrigation status (the first selected location; a small select when "All" is chosen). Actual = solid forest, estimate = dashed gold, 95% band = light gold, dashed vertical line at the last actual year. Subtitle "‹Location› (‹Irrigation›) · ARIMA(p,d,q) — Solid: Historical · Dashed: Estimated". **Re-run Estimation** (mint) → `/prediction?locationId=…&irrigation=…`. Empty state when there's no prediction. Exported as `src/components/charts/HistoricalVsEstimatedChart.tsx` for reuse. |
| 3 | Location Comparison                | 19, 20  | One line per selected location (forest solid, forest dashed, gold, then other palette colors). A shared tooltip lists each location's value for the hovered year. |
| 4 | Irrigation Status Comparison       | 21      | Grouped bars per year: Irrigated (forest) vs Non-irrigated (gold), summed over the selected locations. |
| 5 | Annual Production Changes          | 21      | Year-over-year delta of the total: bars are forest when positive and red when negative, with a zero baseline. Tooltip "‹year› · YoY Change: ±N MT". |

- Layout: charts 1–3 full width; 4 and 5 side by side on `lg`, stacked below.
- Y-axis ticks in `k`. Tooltips show full numbers with thousands separators + "MT".

## Acceptance

- [ ] Each filter updates every chart. Reset restores the defaults.
- [ ] PNG export downloads a sharp image of the chart. The CSV matches what the chart shows.
- [ ] The brush zoom works with mouse and touch.
- [ ] No server action calls on this page (read-only).

## Files

- **New:** `src/app/visualizations/page.tsx`, `src/stores/visualizations.ts`, `src/components/charts/{ChartCard,ChartExportButtons,ProductionTrendChart,HistoricalVsEstimatedChart,LocationComparisonChart,IrrigationComparisonChart,YoyChangeChart}.tsx`, `src/types/charts.ts`
- **Changed:** `src/lib/nav.ts` (enable the link)
