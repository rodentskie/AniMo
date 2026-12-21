# Fix UI 02 - Navigation, Footer & Floating Controls

## Overview

A new app shell: top navbar with an "Analysis & Guide" dropdown, a forest-green footer on every page, and two floating buttons (Interactive Tour and back to top).

Tag: **UI**. Ref: 1–6, 17–33 (navbar on all; dropdown 22; footer 6; floating buttons 2–6, 17–33).

Depends on: 01 (theme).

## Requirements

### 1. Navbar

Replace [Navbar.tsx](../../src/components/layout/Navbar.tsx) and update [nav.ts](../../src/lib/nav.ts).

- **Left:** a logo tile (forest rounded square with a gold rice-sprout icon) + "AniMo" wordmark in Montserrat bold. Update [Logo.tsx](../../src/components/layout/Logo.tsx).
- **Center links:** Home · Dashboard · Data · Estimation · Visualizations · Analysis & Guide ▾
  - Active link: `brand.900` text + 2px underline.
  - **Estimation** → `/prediction`. The label changes, the route does not. Rename the page metadata title "Prediction" → "Estimation".
  - **Dashboard** → `/dashboard` and **Visualizations** → `/visualizations`. Those pages come in specs 08 and 07. Until each exists, hide its link (a flag in `nav.ts`), so there are no dead links.
- **Right:** a **Get Started** button (solid forest) that opens the guided tour (spec 20; until then it links to `/guide`), the `ColorModeButton`, and the existing `UserMenu` (Settings, logout).
- **Mobile (`< md`):** a hamburger menu with the same links. The dropdown items are flattened under an "Analysis & Guide" group label.

### 2. "Analysis & Guide" dropdown (screen 22)

`src/components/layout/NavDropdown.tsx` (Chakra `Menu`). Each item has a bold title, a muted subtitle and a `›` chevron.

| Item                     | Subtitle                          | Route             | Spec |
| ------------------------ | --------------------------------- | ----------------- | ---- |
| Model Evaluation         | MAE, RMSE, MAPE & user feedback   | `/evaluation`     | 11   |
| Results & Interpretation | Plain-language ARIMA insights     | `/interpretation` | 11   |
| Report Generator         | Printable report & CSV            | `/reports`        | 09   |
| About AniMo              | Objectives, methodology & scope   | `/about`          | 10   |
| User Guide               | Tutorials, terms & FAQ search     | `/guide`          | 10   |
| Definition of Terms      | Glossary of key terms             | `/terms`          | —    |

- **Contact Us** ("Send project inquiries" → `/contact`) is added by [spec 17](17-contact-us.spec.md).
- The subtitles only promise what exists. They become "MAE, RMSE, MAPE & residual checks" after [spec 19](19-residual-diagnostics.spec.md), and "PDF, CSV, and printable reports" after [spec 16](16-pdf-report-download.spec.md).
- The trigger shows as active when the current route is one of its items.

### 3. Footer (screen 6)

`src/components/layout/Footer.tsx`, rendered by [AppShell.tsx](../../src/components/layout/AppShell.tsx).

- Forest background, white/muted text, 4 columns (stacked on mobile):
  1. Logo + one-line description ("An ARIMA time-series platform for estimating rice production.").
  2. **Platform Navigation:** Dashboard, Production Data, Estimation, Visualizations.
  3. **Research & Support:** About AniMo & Methodology, Model Evaluation, User Guide & FAQ.
  4. **Data & Governance:** "Production records are entered or imported by authorized users of {organization}. Estimates are statistical projections from historical data and should support, not replace, agricultural planning decisions." (`{organization}` comes from `app_settings`, spec 01; fallback "this deployment".) Then underlined links **Privacy Policy** (`/privacy`) · **Terms of Use** (`/terms-of-use`) from spec 10.
- Bottom row: a thin divider and "© {year} AniMo".

### 4. Floating controls

`src/components/layout/FloatingActions.tsx`, rendered by `AppShell`.

- **Interactive Tour pill:** fixed bottom-right, forest bg, gold `?` icon, white label. It opens the tour (spec 20). Until then, hide it.
- **Back to top:** a white circle `↑` button left of the pill. It shows after about 400px of scroll and smooth-scrolls to the top.
- Stack order: above page content, below modals and toasts. On mobile the pill shows only the icon.

## Acceptance

- [ ] Every visible link goes to an existing page.
- [ ] The dropdown works with mouse and keyboard and closes on Esc and outside click.
- [ ] IAM is unchanged: links to pages the user can't read are hidden as today.
- [ ] The footer and floating buttons never cover form controls on mobile.

## Files

- **New:** `src/components/layout/{NavDropdown,Footer,FloatingActions}.tsx`
- **Changed:** `src/lib/nav.ts`, `src/components/layout/{Navbar,Logo,AppShell}.tsx`, `src/app/prediction/page.tsx` (metadata title only)
