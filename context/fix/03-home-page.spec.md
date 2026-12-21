# Fix UI 03 - Home Page: Hero, Modules & Pipeline

## Overview

Rebuild the home page's top half: a full-bleed photo hero, a tour banner, a grid of the 6 core modules, and an interactive "How AniMo Works" pipeline. Study locations are in spec 04.

Tag: **UI**. Ref: 1–4.

Depends on: 01 (theme), 02 (nav).

## Requirements

### 1. Hero (screen 1)

Replace [Hero.tsx](../../src/components/home/Hero.tsx).

- A full-bleed rice-terrace photo (`public/images/hero.jpg`, royalty-free, credited in the README) with a dark green gradient overlay that is stronger on the left.
- Gold eyebrow: "AniMo · Philippine Agricultural Time-Series Analytics".
- H1, white Montserrat 800 (~64px desktop, ~36px mobile): "Understanding Rice Production Through Data and Technology."
- Lead paragraph: "Explore historical rice production trends and discover data-driven estimates through AniMo's ARIMA time-series model."
- Smaller muted paragraph: "Designed for researchers, students and agricultural planners analysing irrigated and non-irrigated rice harvests across {locations}." `{locations}` is read from the active locations in the DB, never hard-coded ([overview](00-ui-enhancement-overview.spec.md) #13). No "demonstration sample dataset" wording.
- Buttons:
  - **Explore Dashboard →** (gold accent) → `/dashboard` (`/data` until spec 08 exists).
  - **Learn How It Works** (white outline, compass icon) → smooth-scrolls to § 4.
  - **▷ Start 10-Step Guided Tutorial** (gold text link) → opens the tour (spec 20; hidden until then).
- **The mascot stays** (client decision, [overview](00-ui-enhancement-overview.spec.md) #14). [MascotGuide.tsx](../../src/components/home/MascotGuide.tsx) sits in the hero's right column on `lg`, with its "Let's estimate!" speech bubble restyled as a white card with forest text. Below `lg` it shrinks and sits under the buttons. It must stay readable over the photo (soft drop shadow).
- The old `GetStartedCard` and `SearchBar` are removed from home; the new sections replace them.

### 2. Tour banner (screen 2)

`src/components/home/TourBanner.tsx`.

- A full-width mint strip: bold "New to AniMo? Take the Interactive 10-Step Guided Tour" + one line of copy about what the tour covers (our features only).
- Buttons: **▷ Launch Guided Tour** (solid forest; hidden until spec 20) and **Read User Guide** (white outline → `/guide`).

### 3. Core Analytical Modules (screens 2–3)

`src/components/home/ModuleGrid.tsx`. Data comes from a constant array.

- Header: eyebrow "Platform Capabilities", title "Core Analytical Modules", and a right-aligned muted description.
- A 3-column grid (2 on `md`, 1 on mobile) of 6 cards. Each card: a "0N. Module" label, a mint icon tile at top-right, a title, a description, then a divider and an "Open … →" link at the bottom.

  | # | Title                           | Icon (react-icons/lu) | Link              |
  | - | ------------------------------- | --------------------- | ----------------- |
  | 1 | Interactive Dashboard           | `LuLayoutGrid`        | `/dashboard`      |
  | 2 | Historical Rice Production Data | `LuDatabase`          | `/data`           |
  | 3 | ARIMA-Based Estimation          | `LuTrendingUp`        | `/prediction`     |
  | 4 | Data Visualization              | `LuChartColumn`       | `/visualizations` |
  | 5 | Model Evaluation                | `LuSquareCheck`       | `/evaluation`     |
  | 6 | Reports                         | `LuFileText`          | `/reports`        |

- The descriptions only mention what exists: no ADF, no Excel, no PDF.
- Cards whose page doesn't exist yet or that the user can't read are hidden.

### 4. How AniMo Works (screen 4)

`src/components/home/PipelineStages.tsx` (client component).

- Header: eyebrow "Analytical Pipeline", title "How AniMo Works", and a short intro.
- **Left:** a 2-column grid of clickable stage cards ("Stage 0N" + title). The selected card has a mint bg and forest border. Stage 1 is selected by default.
- **Right:** a sticky dark forest panel with gold "Stage 0N of 06", a white title, a description, a divider, then the hint "Click any stage on the left to inspect its role" and a gold link "Try in Estimation →" (`/prediction`).
- Stages (ours; the prototype's ADF stage is dropped):
  1. Historical Data Collection
  2. Data Preparation (validation, missing-year check)
  3. ARIMA Model Configuration (p, d, q in Settings)
  4. Rice Production Estimation
  5. Model Evaluation (MAE / RMSE / MAPE)
  6. Outlook & Recommendation
- The cards are buttons (`aria-pressed`), so the keyboard works.

## Acceptance

- [ ] The hero text stays readable over the image in both color modes and on mobile.
- [ ] "Learn How It Works" scrolls to the pipeline section.
- [ ] Selecting a stage updates the panel. It works with a keyboard.
- [ ] No module card links to a missing page.

## Files

- **New:** `src/components/home/{TourBanner,ModuleGrid,PipelineStages}.tsx`, `public/images/hero.jpg`
- **Changed:** `src/components/home/Hero.tsx`, `src/app/page.tsx`
