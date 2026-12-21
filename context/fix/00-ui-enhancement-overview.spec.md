# UI Enhancement — Overview

## Overview

The client sent 33 screenshots (`context/screenshots/ui-enhancement/1.jpg` … `33.jpg`) of a **prototype they built in Google AI Studio**. They show a whole redesigned app, not notes on our current screens. The fix is split into the spec files below, each covering one or two features.

- **Specs 01–11 and 20** are the redesign itself. They are UI only, plus read-only queries.
- **Specs 12–19** are the features in the prototype that need **API, schema or IAM changes** so the new UI can work as the client showed it.

Screenshot `24.jpg` is a duplicate of `23.jpg`.

## Tags used in every spec

| Tag        | Meaning                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| **UI**     | Pure presentation: layout, theme, copy, client-only interaction. No server change.                       |
| **READ**   | UI plus a new **read-only** Prisma query in a server component. No new action, no schema change.         |
| **API**    | New or changed Server Action / route handler, new library code, or a new dependency.                     |
| **schema** | Prisma schema change + migration (`npm run db:migrate`, never `db push`); `database-schema.md` updated.  |
| **IAM**    | New resource/actions, plus seed and migration updates for the system policies.                           |

## Spec files

| #  | Spec                                                                              | Tags              | Screens        |
| -- | --------------------------------------------------------------------------------- | ----------------- | -------------- |
| 01 | [Theme, design system & app settings](01-theme-design-system.spec.md)             | UI + API + schema + IAM | all      |
| 02 | [Navigation, footer & floating controls](02-navigation-footer.spec.md)            | UI                | 1–6, 17–33     |
| 03 | [Home page: hero, modules, pipeline](03-home-page.spec.md)                        | UI                | 1–4            |
| 04 | [Home page: study locations](04-study-locations.spec.md)                          | READ              | 5, 6, 9        |
| 05 | [Data page restyle](05-data-page-restyle.spec.md)                                 | UI                | 11             |
| 06 | [Estimation page restyle](06-estimation-page-restyle.spec.md)                     | UI                | 12, 13         |
| 07 | [Visualizations page](07-visualizations-page.spec.md)                             | UI + READ         | 14, 17–22      |
| 08 | [Dashboard page](08-dashboard-page.spec.md)                                       | READ              | 8, 25          |
| 09 | [Report generator](09-report-generator.spec.md)                                   | UI + READ         | 15, 33         |
| 10 | [About, User Guide & legal pages](10-about-guide-pages.spec.md)                   | UI                | 6, 25–32       |
| 11 | [Interpretation page & Evaluation restyle](11-interpretation-evaluation.spec.md)  | UI + READ         | 22             |
| 12 | [Estimation series options: horizon, year range, combined](12-estimation-series-options.spec.md) | API + schema | 12, 15, 33 |
| 13 | [ADF stationarity test](13-adf-stationarity-test.spec.md)                         | API               | 2, 4, 12, 13, 27 |
| 14 | [ARIMA parameter modes, fitted parameters & run metrics](14-arima-parameter-modes.spec.md) | API + schema | 12, 13, 31 |
| 15 | [Excel import & export](15-excel-import-export.spec.md)                           | API               | 2, 11, 26      |
| 16 | [PDF report download](16-pdf-report-download.spec.md)                             | UI (new deps)     | 3, 15, 33      |
| 17 | [Contact Us](17-contact-us.spec.md)                                               | API + schema + IAM | 6, 22, 23     |
| 18 | [Location profile & interactive map](18-location-profile-map.spec.md)             | API + schema      | 5, 9           |
| 19 | [Residual diagnostics](19-residual-diagnostics.spec.md)                           | API + schema      | 3, 22          |
| 20 | [Interactive guided tour](20-guided-tour.spec.md)                                 | UI                | 7–16           |

## Build order

01 → 02 → … → 20, in number order.

- 12, 13 and 14 are built in that order, because each one builds on the previous one's series and `d` logic.
- The tour (20) comes last, because its steps point at things on every page, including the ADF test, PDF and Excel.
- Branch per spec: `fix/ui-<name>` (e.g. `fix/ui-theme`, `fix/adf-test`).

## Prototype features → where they are handled

Specs 01–11 and 20 link here by item number.

| #  | Prototype feature (screens)                                                         | Handled in                                                                    |
| -- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1  | ADF stationarity test, "Apply Differencing & Retest" (2, 4, 12, 13, 27)             | [13](13-adf-stationarity-test.spec.md)                                        |
| 2  | Automatic (AICc) / Manual p,d,q (12)                                                | [14](14-arima-parameter-modes.spec.md)                                        |
| 3  | Horizon slider 1–15 yrs, start/end year (12)                                        | [12](12-estimation-series-options.spec.md)                                    |
| 4  | "Combined (Irrigated + Non-irrigated)" series (12, 15, 33)                          | [12](12-estimation-series-options.spec.md)                                    |
| 5  | Fitted parameters line (12)                                                         | [14](14-arima-parameter-modes.spec.md): coefficients, σ², log-likelihood, AIC/AICc |
| 6  | PDF download (3, 15, 33)                                                            | [16](16-pdf-report-download.spec.md)                                          |
| 7  | Excel import/export (2, 11, 26)                                                     | [15](15-excel-import-export.spec.md)                                          |
| 8  | Contact Us form (6, 22, 23)                                                         | [17](17-contact-us.spec.md)                                                   |
| 9  | Interactive Philippines map (5, 9)                                                  | [18](18-location-profile-map.spec.md)                                         |
| 10 | Photos, region caption and description per location (5, 9)                          | [18](18-location-profile-map.spec.md)                                         |
| 11 | Residual diagnostic plots (3, 22)                                                   | [19](19-residual-diagnostics.spec.md)                                         |
| 12 | Anonymous use (25), "Claim Admin Access" (11)                                       | **Blocked**: login always required (decision A)                               |
| 13 | Hard-coded provinces and "demonstration sample dataset" wording                     | Seeded as locations in [18](18-location-profile-map.spec.md); copy reads names from the DB (decision B) |
| 14 | Dark vs light default, mascot                                                       | [01](01-theme-design-system.spec.md) app settings (default: Forest & Gold, light); mascot kept in [03](03-home-page.spec.md) |
| 15 | About / FAQ / Privacy / Terms text                                                  | Written in [10](10-about-guide-pages.spec.md); footer text in [02](02-navigation-footer.spec.md) |

## Client decisions

The client answered every open question. These answers apply to all the specs.

| # | Item | Decision | Applied in |
| - | ---- | -------- | ---------- |
| A | Anonymous access, "Claim Admin Access" | **Blocked.** Every page and route handler requires login; roles come only from IAM. Guide and FAQ copy say an account is required. **Only exception:** `/privacy` and `/terms-of-use` are public and linked from the login page. | All specs (pages call `getCurrentUser()` / `requirePermission`), [05](05-data-page-restyle.spec.md), [10](10-about-guide-pages.spec.md) |
| B | Study provinces, "demonstration sample dataset" wording | **Not hard-coded.** Nueva Ecija, Pangasinan and South Cotabato are seeded as location rows (with region, description and coordinates) only when missing; every text reads location names from the DB. No demo-data wording. | [18](18-location-profile-map.spec.md), [03](03-home-page.spec.md), [10](10-about-guide-pages.spec.md) |
| C | ARIMA coefficients | **Shown.** The `arima` package prints a fit summary in verbose mode; we capture and parse it (coefficients, mean, σ², log-likelihood, AIC), with an approximate fallback. | [14](14-arima-parameter-modes.spec.md) |
| D | Color mode, theme, mascot | **Configurable in the app** (Settings → Appearance: theme preset + default color mode). The default is the client's Forest & Gold in light mode. **The mascot stays.** | [01](01-theme-design-system.spec.md), [03](03-home-page.spec.md), [20](20-guided-tour.spec.md) |
| E | About, FAQ, Data & Governance, Privacy and Terms text | **Written** in the specs. The organization name and privacy contact come from app settings. The legal text is a template for the client's legal/DPO review before go-live. | [10](10-about-guide-pages.spec.md), [02](02-navigation-footer.spec.md), [01](01-theme-design-system.spec.md) |

## Testing (applies to every spec)

- `npm run lint` and `npm run build` pass.
- Specs with a **schema** tag: `npm run db:migrate` then `npm run db:status` is clean; the existing data still loads.
- Manual: light and dark mode, at mobile (375px), tablet (1024px) and desktop (1440px).
- Manual: as Admin, Analyst and Viewer. Nav items, buttons and tour steps follow IAM.
- Signed out: every new page and route handler redirects to `/login` (or returns 401), except `/privacy` and `/terms-of-use`.
- Specs tagged **UI/READ only** (02–11, 20): `git diff --stat` shows no changes in `prisma/`, `src/actions/` or `src/app/api/`.
