# Fix UI 04 - Home Page: Study Locations

## Overview

A "Study Locations" section on the home page: one card per active location with its latest production, plus a detail panel for the selected location with key stats and shortcuts. It uses real data from `production_records`.

Tag: **READ**. Ref: 5, 6, 9.

Depends on: 01 (theme), 03 (home layout).

## Requirements

### 1. Data (server component, `src/app/page.tsx`)

A new helper `getLocationSummaries()` in `src/lib/location-summary.ts` (`server-only`). For each **active** location, it returns:

| Field               | Source                                                    |
| ------------------- | --------------------------------------------------------- |
| `latestYear`        | Max `year` with records                                   |
| `latestTotal`       | Sum of irrigated + non-irrigated for `latestYear`         |
| `latestIrrigated`   | `IRRIGATED` production for `latestYear` (or `null`)       |
| `latestNonIrrigated`| `NON_IRRIGATED` production for `latestYear` (or `null`)   |
| `averageAnnual`     | Average of the yearly totals                              |
| `recordCount`       | Number of records                                         |

- Use one `groupBy` or one raw query over `production_records` (no N+1). Convert `Decimal` → `number` before passing to the client.
- Skip the section when the user lacks `dataset:Read`.
- Locations with no records are still listed, with "No data yet".

### 2. Section layout (screen 5)

`src/components/home/StudyLocations.tsx` (client component, holds the selected location in state).

- Header: eyebrow "Geographic Focus", title "Study Locations", and a right-aligned muted description ("Select a location card to inspect its historical production summary and launch location-specific analysis.").
- **Location cards** (3 per row on `lg`, 2 on `md`, 1 on mobile; if there are more than 6, show the first 6 + "View all in Data →"):
  - A top photo: one of 3 generic rice-field images in `public/images/locations/`, chosen by index. Real photos, region captions and descriptions come in [spec 18](18-location-profile-map.spec.md); these images stay as the fallback.
  - A muted caption "municipality · barangay" (whatever exists), the bold location name (province), and `latestTotal MT (latestYear)` in monospace.
  - The selected card has a 2px forest border. Cards are buttons (`aria-pressed`).
- The **map** column from the prototype is added in [spec 18](18-location-profile-map.spec.md), which needs coordinates. Until then the cards use the full width.

### 3. Selected location panel (screens 6, 9)

- Caption "Selected Location · ‹municipality/barangay›" and the big location name.
- 4 stats in a row (2×2 on mobile), with a muted label and a monospace value:
  Latest Output (‹year›) · Average Annual · Latest Irrigated · Latest Non-irrigated.
- Buttons: **Open in Dashboard** (solid forest → `/dashboard?locationId=…`, or `/data?locationId=…` until spec 08) and **Run Estimation** (outline → `/prediction?locationId=…`).
- A small note: "Computed from N production records." The prototype's "demonstration sample dataset" line is dropped.

## Acceptance

- [ ] The numbers match `production_records` (check one location by hand in Prisma Studio).
- [ ] One DB round trip for the whole section.
- [ ] Empty state when there are no active locations.
- [ ] The links carry the right `locationId` and the target pages preselect it.

## Files

- **New:** `src/lib/location-summary.ts`, `src/types/location-summary.ts`, `src/components/home/StudyLocations.tsx`, `public/images/locations/*.jpg`
- **Changed:** `src/app/page.tsx`
