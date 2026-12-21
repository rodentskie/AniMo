# Fix UI 20 - Interactive Guided Tour

## Overview

A 10-step guided tour that runs only in the browser. A modal card walks the user through the app; it moves between pages and puts a gold highlight ring around the part of the page each step explains. It can be started from several places, and it opens by itself once after a user's first login.

Tag: **UI**. Ref: 7–16.

Depends on: 01–19. It is built last because it targets elements on every page. Once those specs land, the step text mentions ADF (step 6), Automatic/Manual parameters (step 6), Excel (step 5) and PDF (step 9).

## Requirements

### 1. State

- zustand store `src/stores/tour.ts`: `isOpen`, `step`, `open()`, `next()`, `back()`, `close()`.
- "Seen" is saved in `localStorage` (`animo.tour.seen = "1"`), **not** in the DB, so there's no schema change.
- Step definitions in `src/lib/tour-steps.ts`: `{ route, target?: string /* data-tour id */, title, body, permission? }[]`.
- Targets are marked with `data-tour="<id>"` attributes on the existing elements (nav links, section wrappers).

### 2. Entry points

Enable the hidden buttons from earlier specs:

- Navbar **Get Started** (spec 02)
- Floating **Interactive Tour** pill (spec 02)
- Hero **▷ Start 10-Step Guided Tutorial** and banner **Launch Guided Tour** (spec 03)
- Guide **Replay 10-Step Tutorial** (spec 10)
- **Auto-open once** on `/` after login, when `animo.tour.seen` is not set.

### 3. Modal (screens 7–16)

`src/components/tour/TourModal.tsx` (Chakra `Dialog`, portal).

- A centered card about 560px wide (full width minus margins on mobile).
- **Header:** forest bg, gold circular badge with the step number, white "Step N of 10", and an `×` close button.
- **Progress bar** under the header: forest fill on a mint track, `N/10` wide, animated.
- **Body:** title (Montserrat 800, `brand.900`) + paragraph. Steps 1 and 10 show the small mascot image beside the text. The last step shows a ✓ circle icon before the title.
- **Footer:** a divider, then **Skip Tour** (ghost, left), **‹ Back** (outline; disabled on step 1) and **Next ›** (solid forest). On the last step, Next reads **Start Exploring AniMo ›** and closes the tour.
- Closing in any way (×, Skip, Esc, final button) sets `animo.tour.seen`.

### 4. Backdrop & highlight

`src/components/tour/TourSpotlight.tsx`.

- Backdrop: a dark green tint (`brand.900` at about 55% opacity) over the page.
- When the step has a `target`, draw a 2px gold (`accent.400`) rounded ring around the target's bounding box (+8px padding), above the backdrop, so the target looks lifted (screens 8, 10, 11, 12, 14, 15).
- Scroll the target into view (`block: "center"`). Update on scroll and resize (`ResizeObserver` + rAF).
- If the target is missing (hidden by IAM or not rendered yet), show the modal without the ring.

### 5. Navigation between pages

- On `next()`/`back()`, if the step's `route` differs from the current path, `router.push(route)` first, then wait for the target to mount (poll up to about 2s) before placing the ring.
- Steps whose `permission` the user lacks are skipped (the user's permissions are passed in from `AppShell`).

### 6. Steps

The text is adapted to our real features; the prototype mentions ADF, PDF and anonymous use, which we don't have.

| #  | Route             | Target                 | Title                               | Body                                                                              |
| -- | ----------------- | ---------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| 1  | `/`               | —                      | Welcome to AniMo                    | AniMo uses the ARIMA time-series model to analyse historical rice production and estimate future trends. |
| 2  | `/`               | `nav-dashboard`        | Explore the Dashboard               | Review summary statistics (latest output, totals, annual averages) and comparison charts. |
| 3  | `/`               | `home-locations`       | Select a Location                   | Click a location card to inspect its production profile.                          |
| 4  | `/`               | `nav-data`             | Understand the Rice Production Data | Each record has a Year, Location, Production in Metric Tons (MT) and Irrigation Status. |
| 5  | `/data`           | `data-header`          | Input or Select Data                | Filter and inspect records. Users with permission can add entries or import CSV files. |
| 6  | `/prediction`     | `estimation-setup`     | Generate an Estimation              | Choose a location and irrigation status, then run the active ARIMA model.          |
| 7  | `/prediction`     | `estimation-results`   | Understand the Results              | Review the forecast chart, 95% interval, estimates table, outlook and planting recommendation. |
| 8  | `/visualizations` | `viz-filters`          | Explore Data Visualizations         | Hover for exact values, drag the zoom slider, switch chart types and export PNG or CSV. |
| 9  | `/reports`        | `report-header`        | Export Results                      | Print the full report (or save it as PDF) and export the figures as CSV.           |
| 10 | `/`               | —                      | Tutorial Complete                   | You're ready to explore AniMo! Start analysing rice production trends.             |

## Acceptance

- [ ] Back, Next, Skip, × and Esc all work. Focus is trapped in the modal and returns to the trigger on close.
- [ ] The highlight ring follows its target on scroll and resize, on mobile too.
- [ ] Moving across pages works in both directions. Reloading mid-tour just closes it.
- [ ] The tour auto-opens only once per browser. A Viewer gets no steps for pages they can't read.

## Files

- **New:** `src/stores/tour.ts`, `src/lib/tour-steps.ts`, `src/components/tour/{TourProvider,TourModal,TourSpotlight}.tsx`
- **Changed:** `src/components/layout/{AppShell,Navbar,FloatingActions}.tsx`, `src/components/home/{Hero,TourBanner,StudyLocations}.tsx`, `src/app/guide/page.tsx`, and the target elements (`data-tour` attributes)
