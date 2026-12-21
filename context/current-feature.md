# Current Feature: Home Page: Hero, Modules & Pipeline

Spec: `context/fix/03-home-page.spec.md` (part of `00-ui-enhancement-overview.spec.md`)

## Status

In Progress

## Goals

- **Hero** (replace `Hero.tsx`):
  - Full-bleed rice-terrace photo `public/images/hero.jpg` (royalty-free, credited in the README) with a dark green gradient overlay, stronger on the left
  - Gold eyebrow "AniMo · Philippine Agricultural Time-Series Analytics"; white Montserrat 800 H1 (~64px desktop, ~36px mobile) "Understanding Rice Production Through Data and Technology."
  - Lead paragraph, plus a smaller muted paragraph whose `{locations}` comes from the active locations in the DB (never hard-coded; no "demonstration sample dataset" wording)
  - Buttons: **Explore Dashboard →** (gold accent, `/data` until `/dashboard` exists), **Learn How It Works** (white outline, compass icon, smooth-scrolls to the pipeline), **▷ Start 10-Step Guided Tutorial** (gold text link, hidden until spec 20)
  - `MascotGuide` stays: right column on `lg`, smaller and under the buttons below `lg`; "Let's estimate!" bubble restyled as a white card with forest text and a soft drop shadow
  - `GetStartedCard` and `SearchBar` removed from home
- **`TourBanner.tsx`**: full-width mint strip with bold "New to AniMo? Take the Interactive 10-Step Guided Tour" + one line about the tour; **▷ Launch Guided Tour** (solid forest, hidden until spec 20) and **Read User Guide** (white outline → `/guide`)
- **`ModuleGrid.tsx`** (constant array): eyebrow "Platform Capabilities", title "Core Analytical Modules", right-aligned muted description; 3/2/1-column grid of 6 cards ("0N. Module" label, mint icon tile top-right, title, description, divider, "Open … →" link)
  - Interactive Dashboard (`LuLayoutGrid`, `/dashboard`), Historical Rice Production Data (`LuDatabase`, `/data`), ARIMA-Based Estimation (`LuTrendingUp`, `/prediction`), Data Visualization (`LuChartColumn`, `/visualizations`), Model Evaluation (`LuSquareCheck`, `/evaluation`), Reports (`LuFileText`, `/reports`)
  - Cards hidden when the page doesn't exist yet or the user can't read it; descriptions mention only existing features (no ADF, Excel, PDF)
- **`PipelineStages.tsx`** (client): eyebrow "Analytical Pipeline", title "How AniMo Works", short intro
  - Left: 2-column grid of stage buttons ("Stage 0N" + title, `aria-pressed`); selected = mint bg + forest border; Stage 1 selected by default
  - Right: sticky dark forest panel: gold "Stage 0N of 06", white title, description, divider, hint "Click any stage on the left to inspect its role", gold "Try in Estimation →" (`/prediction`)
  - Stages: Historical Data Collection; Data Preparation; ARIMA Model Configuration; Rice Production Estimation; Model Evaluation; Outlook & Recommendation

## Notes

- Depends on specs 01 (theme) and 02 (nav); use semantic tokens, no hard-coded hex
- Study locations section is spec 04, not this one
- No dead links: reuse the `available` flags in `src/lib/nav.ts`. Today `/dashboard`, `/visualizations`, `/reports` and `/guide` don't exist, so those cards and the "Read User Guide" button are hidden (the tour banner has no visible buttons until spec 10 or 20)
- Module card visibility also follows IAM read permissions (e.g. `dataset:Read`, `prediction:Read`, `evaluation:Read`)
- `public/images/hero.jpg` must be a royalty-free photo supplied/sourced and credited in the README
- Acceptance: hero text readable over the image in both color modes and on mobile; "Learn How It Works" scrolls to the pipeline; stage selection updates the panel and works by keyboard; no module card links to a missing page
- Files — New: `src/components/home/{TourBanner,ModuleGrid,PipelineStages}.tsx`, `public/images/hero.jpg`; Changed: `src/components/home/Hero.tsx`, `src/app/page.tsx`
