# Fix UI 10 - About, User Guide & Legal Pages

## Overview

Static content pages with their **final text**:

- **About AniMo** (`/about`): project, objectives, methodology, scope and significance.
- **User Guide & Help Center** (`/guide`): search, step-by-step guide cards, FAQ, and a link to the glossary.
- **Privacy Policy** (`/privacy`) and **Terms of Use** (`/terms-of-use`), linked from the footer.
- `/terms` (Definition of Terms) gets the new card style.

The text lives in typed content files, not in components. About, Guide and Terms **require login** like every page. **Privacy Policy and Terms of Use are the only public pages** in the app, so people can read them from the login page before signing in (see § 6).

Tag: **UI** (+ reads `app_settings` and active locations). Ref: 6, 25–32.

Depends on: 01 (theme, app settings), 02 (dropdown, footer).

## Content rules

- Items marked **[NN]** describe a feature from a later spec. The content file still holds them, but each has a `requires` key (`"adf"`, `"paramModes"`, `"seriesOptions"`, `"excel"`, `"pdf"`, `"contact"`, `"map"`, `"residuals"`). They stay hidden until a constant in `src/lib/features.ts` marks that feature as shipped. Each later spec flips its flag. This way the copy never promises something that isn't there yet.
- **Location names are never hard-coded.** `{locations}` below is filled from the active locations in the DB, e.g. "Nueva Ecija, Pangasinan and South Cotabato".
- `{organization}` and `{contactEmail}` come from `app_settings` (spec 01). The fallbacks are "the organization operating this AniMo deployment" and "your system administrator".
- The legal text is a **template**. Before going live, the client's legal counsel or Data Protection Officer must review it.

## Requirements

### 1. About AniMo `/about` (screens 29–32)

- Breadcrumb "Home / About AniMo", eyebrow "Research Overview", title "About AniMo".
- Subtitle: *AniMo: An ARIMA (Autoregressive Integrated Moving Average) Time-Series Model for Estimating Rice Production Trends in the Philippines.*
- Five numbered section cards, stacked, `maxW="6xl"`. The content goes in `src/lib/about-content.ts`.

**1. About the Project**

> Rice is the primary staple crop of the Philippines, so reliable monitoring of past harvests and forward estimates of production are essential for agricultural planning. AniMo is a web-based analytics platform that brings time-series forecasting to agricultural offices, researchers and students through a simple, visual interface. Authorized users record historical rice production per location and irrigation status, explore trends through interactive charts, and estimate production for the coming years with an ARIMA model.

**2. Research Objectives** (bullets)

- Organize and visualize historical annual rice production (in metric tons) for {locations}, separated by irrigation status.
- **[13]** Test each production series for stationarity using the Augmented Dickey-Fuller (ADF) unit-root test and determine the differencing it needs.
- Develop and fit ARIMA (p, d, q) models that estimate rice production several years ahead for irrigated, non-irrigated **[12]** and combined series.
- Assess forecasting performance objectively through a chronological train/test split using MAE, RMSE and MAPE.
- Translate the estimates into a plain-language production outlook and planting recommendation.

**3. Methodology**

Intro: *AniMo follows the Box-Jenkins approach to time-series modelling:*

1. **Historical Data Preparation:** Records are ordered by year and checked for completeness (no missing years), non-negative values and a valid irrigation status. A series needs about ten years of data before it can be modelled.
2. **[13] Stationarity Testing:** The ADF regression tests for a unit root against MacKinnon critical values at the 1%, 5% and 10% levels. A non-stationary series is differenced and tested again.
3. **Model Selection and Fitting:** **[14]** The order (p, d, q) is chosen automatically (candidate models are compared and the one with the lowest corrected Akaike Information Criterion, AICc, is kept), entered manually, or taken from the administrator's active model. Coefficients are estimated by conditional sum of squares followed by maximum likelihood (CSS-MLE).
4. **Estimation:** The fitted model projects production for the selected number of future years, with a 95% interval computed from the forecast error variance (estimate ± 1.96 × √variance).
5. **Chronological Evaluation:** The most recent years are held out as a test set, and MAE, RMSE and MAPE measure how far the out-of-sample estimates are from actual production **[19]**, with residual plots showing where the model over- or under-estimates.
6. **Production Outlook:** The average estimate is compared with the historical average. More than 5% above is a *Favorable* outlook, more than 5% below is *Low*, and anything in between is *Moderate*.

**4. Scope and Limitations**

> AniMo covers the locations registered by its administrators, currently **{locations}**. It analyses three core variables: Time (Year), Rice Production (Metric Tons) and Irrigation Status (Irrigated or Non-irrigated). Univariate ARIMA models project future values only from the past production series. They do not directly account for typhoons, El Niño droughts, pest outbreaks, changes in planted area or input costs. Estimates are statistical projections and should be read together with expert and local knowledge. The quality of every estimate depends on the completeness and accuracy of the records entered or imported.

**5. Significance of the Study**

> By combining statistical rigor (stationarity testing, ARIMA parameter estimation and holdout error evaluation) with clear charts, plain-language interpretations and exportable reports, AniMo lowers the technical barrier to agricultural trend analysis. It helps local agricultural offices, researchers, students and planners discuss rice production with evidence rather than guesswork.

### 2. User Guide & Help Center `/guide` (screens 25–28)

- Breadcrumb "Home / User Guide & Help Center", title, subtitle "Search step-by-step instructions, term explanations, and frequently asked questions."
- **▷ Replay 10-Step Tutorial** (solid forest) at top-right. It opens the tour (spec 20); hidden until then.
- **Search:** a full-width input with an icon ("Search tutorials, ARIMA parameters, ADF test, dataset import, reports…"). It filters the guide cards, FAQ items **and** glossary terms (from [terms.ts](../../src/lib/terms.ts)) client-side, case-insensitive. Reuse the [TermsSearch](../../src/components/terms/TermsSearch.tsx) pattern. Shows "No results" when nothing matches.
- **Definition of Terms:** a short section that links to `/terms`, plus matching glossary terms when searching.
- Content in `src/lib/guide-content.ts`.

**Step-by-Step Documentation** (a 2-column grid of cards: "0N. Guide" label, title, paragraph; cards hidden by a flag are left out, and the numbers that remain run in order)

| # | Title | Text |
| - | ----- | ---- |
| 01 | Getting Started with AniMo | Sign in with the account your administrator created. The Home page summarizes each study location. Click a card to see its latest output, or press **Get Started** to take the 10-step guided tour. |
| 02 | How to Navigate the Dashboard | Open **Dashboard** from the top bar. Choose a location, start year, end year and irrigation status, then click **Apply Filters** to recalculate the six summary cards and the charts. |
| 03 | How to Select a Location | Pick a location from the cards **[18]** (or the map) on the Home page, the Dashboard filters, or the Location field on the Data, Estimation, Evaluation and Report pages. |
| 04 | How to View Historical Data | Open **Data**. Search by location or year, filter by irrigation status, sort by year or production, and change the rows per page. Download the filtered table as CSV **[15]** or Excel. |
| 05 | How to Import a Dataset | Users with import permission click **Import Dataset** on the Data page and choose a CSV **[15]** or Excel (.xlsx) file of up to 2 MB. Required columns: `province`, `year`, `irrigation`, `production`; optional: `municipality`, `barangay`. Every row is checked, errors are listed by row number, and existing years are updated. |
| 06 | **[14]** How to Configure ARIMA (p, d, q) | On the Estimation page choose **Automatic (AICc)** to let AniMo pick the order, **Manual** to enter p (autoregressive), d (differencing) and q (moving average) yourself, or **Active model** to use the order an administrator set in Settings → Models. |
| 07 | **[13]** How to Interpret ADF Stationarity Results | Click **Test Stationarity (ADF)**. The series is stationary when the ADF statistic is more negative than the 5% critical value (p < 0.05). If it isn't, click **Apply Differencing & Retest**; the number of differences needed is the model's *d*. |
| 08 | How to Run an Estimation | Select the location, irrigation status **[12]** (Irrigated, Non-irrigated or Combined), historical years and horizon (1–15 years), then click **Run Estimation**. The chart, table, outlook and recommendation show the new results. |
| 09 | How to Understand MAE, RMSE and MAPE | MAE is the average absolute error in metric tons. RMSE is also in metric tons but penalizes large misses more. MAPE is the average error as a percentage of actual production. Lower is better for all three; they are measured on the most recent years, which are held out from fitting. |
| 10 | How to Read Interactive Charts | Hover over a point or bar for exact values, drag the slider under trend charts to zoom into specific years, switch between Line and Area, and download any chart as PNG or its data as CSV. |
| 11 | How to Generate and Download Reports | After running an estimation, open **Analysis & Guide → Report Generator**, choose the location and series, then **Download as PDF** **[16]**, **Export as CSV** or **Print Report**. |

When a flag is off, the text drops the bracketed part (e.g. card 04 ends at "as CSV.", and card 08 omits "Combined" and the year/horizon controls).

**Frequently Asked Questions** (Chakra `Accordion`, first item open)

1. **Do I need an account to use AniMo?** Yes. Every page requires signing in. Accounts are created by an administrator; there is no self-registration.
2. **Where does the production data come from?** From records entered or imported by authorized users of this deployment. AniMo doesn't download data automatically. The team that imports the data is responsible for its source, for example official Philippine Statistics Authority (PSA) releases.
3. **Why can't I run an estimation for a location?** A series needs about ten consecutive years with no missing year. **[12]** For the Combined series, both irrigation statuses must be present in every year. The page tells you which years are missing.
4. **Why do estimates change when I run the model again?** Results depend on the data, **[12]** the selected years and horizon, **[14]** and the parameter mode. Adding or correcting records, or choosing a different (p, d, q), changes the fitted model. Every run is saved, and the latest one is shown.
5. **What does the 95% interval mean?** It's the range where production is expected to fall with about 95% probability if the past pattern continues. A wider band means less certainty, and the band usually widens for later years.
6. **What do Favorable, Moderate and Low mean?** They compare the average estimate with the historical average: more than 5% above is Favorable, more than 5% below is Low, and anything in between is Moderate.
7. **Does AniMo account for typhoons, drought or pests?** Not directly. ARIMA uses only past production, so sudden events show up only after they appear in the data.
8. **Why can't I see some buttons or pages?** Access depends on your role (Admin, Analyst or Viewer). Ask an administrator if you need more access.
9. **[17] How do I ask a question or report a problem?** Use **Analysis & Guide → Contact Us**. Administrators read the messages in Settings → Messages.

### 3. Privacy Policy `/privacy` (public)

Breadcrumb "Home / Privacy Policy", title, "Last updated: {date}" (a constant in the content file), then numbered section cards. Content in `src/lib/legal-content.ts`.

1. **Who we are.** AniMo is operated by {organization} ("we"). This policy explains what personal information AniMo collects and how it is used, in line with the Data Privacy Act of 2012 (Republic Act No. 10173).
2. **Information we collect.**
   - *Account details:* first and last name, email address and assigned role. Your password is stored only as a one-way hash and is never kept in readable form.
   - *Sign-in records:* the email entered, IP address, time and whether the sign-in succeeded. They are used to block repeated failed sign-ins.
   - *Activity records:* production records, imports, estimations and evaluations you create are linked to your account. Changes to data, users, roles and settings are kept in an audit log (passwords are never included).
   - *Content you submit:* feedback ratings and comments, **[17]** and contact messages including the name and email you enter.
   - *Uploaded files:* dataset files you import are kept in private storage as a record of what was imported.
3. **How we use it.** To let you sign in and use the features your role allows, to keep the system secure, to keep an accountable record of changes, **[17]** to answer your messages, and to improve AniMo based on feedback.
4. **Cookies and browser storage.** AniMo uses one essential cookie that keeps you signed in. Your browser also stores your color-mode preference and whether you've completed the guided tour. There are no advertising or analytics cookies.
5. **Sharing.** We don't sell personal information. It's processed only by the service providers that host the application, database and file storage (Cloudflare R2), under their data-protection terms, or when the law requires disclosure.
6. **Retention.** Account details are kept while the account exists; deactivated accounts are kept so the history stays accurate. Sign-in records are deleted after 30 days. The audit log, estimations, feedback **[17]** and messages are kept as system records unless an administrator deletes them.
7. **Security.** Connections use HTTPS, passwords are hashed, access is limited by role, uploaded files are stored privately, and repeated failed sign-ins are blocked.
8. **Your rights.** You may ask to access or correct your personal information, or object to its processing, and ask for its deletion where it isn't needed for audit or legal purposes. Contact {contactEmail}. You may also file a complaint with the National Privacy Commission.
9. **Changes.** We may update this policy. The date above shows the latest version.

### 4. Terms of Use `/terms-of-use` (public)

Same layout as the Privacy Policy; content in `src/lib/legal-content.ts`.

1. **Acceptance.** By signing in to AniMo you agree to these terms. If you don't agree, don't use the system.
2. **Accounts.** Accounts are issued by administrators of {organization}. Keep your password confidential; you're responsible for activity under your account. Administrators may deactivate accounts that break these terms.
3. **Acceptable use.** Don't try to access data or functions outside your role, enter records you know are false, upload harmful files, or disrupt or overload the system.
4. **Data you submit.** Only import or enter data you're allowed to use, and make sure it's as accurate as you can. Submitted records, changes and files are kept as part of the system's history.
5. **Estimates are not guarantees.** Estimates, outlooks and recommendations are statistical projections from historical data. They can be wrong, and they don't account for events such as typhoons, drought or pests. Use them to support, not replace, professional judgment.
6. **Availability.** AniMo is provided "as is". Features may change, and the system may be unavailable for maintenance.
7. **Limitation of liability.** To the extent permitted by law, {organization} isn't liable for losses from decisions made using AniMo's estimates or from interruptions of the service.
8. **Governing law.** These terms are governed by the laws of the Republic of the Philippines.
9. **Changes and contact.** We may update these terms; the date above shows the latest version. Questions: {contactEmail}.

### 5. Definition of Terms `/terms` restyle

- Breadcrumb + title in the new style. [TermCard](../../src/components/terms/TermCard.tsx) uses the module-card look (mint icon tile, Montserrat title). Same content.

### 6. Public access to the legal pages

**Proxy** ([src/proxy.ts](../../src/proxy.ts)): add both paths to the matcher's exclusions, matching the **exact paths only**:

```ts
matcher: ["/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|icon.png|login|privacy$|terms-of-use$|.*\\.png$).*)"],
```

**Rendering:** both pages call `getCurrentUser()`:

- **Signed in:** render inside `AppShell` (navbar, footer, floating buttons) like any page.
- **Signed out:** render inside a new minimal `PublicShell`: a header with the logo (not a link into the app) and a **← Back to sign in** link to `/login`, the same legal card layout, and a one-line footer "© {year} AniMo". No nav, user menu, tour, or links to signed-in pages.

**What a public page may read:** only `app_settings` (`organizationName`, `privacyContactEmail`, theme) and the static content. **No** locations, users or other DB data. `{locations}` is never used in the legal text.

**Login page** ([src/app/login/page.tsx](../../src/app/login/page.tsx), [LoginForm.tsx](../../src/components/auth/LoginForm.tsx)): under the **Sign in** button, add the muted small text "By signing in, you agree to the [Terms of Use](/terms-of-use) and acknowledge the [Privacy Policy](/privacy)." Both links open in the same tab, and the legal pages link back to `/login`.

## Acceptance

- [ ] All pages render from the content files, and there's no copy in the components.
- [ ] `{locations}`, `{organization}` and `{contactEmail}` are filled from the DB, and the fallbacks show when they're empty.
- [ ] Items behind an unshipped feature flag are hidden, so nothing describes a feature that isn't live.
- [ ] The guide search filters all three groups and clears correctly; the accordion is keyboard accessible.
- [ ] Signed out: `/privacy` and `/terms-of-use` load with `PublicShell`, and `/about`, `/guide`, `/terms` and every other page still redirect to `/login`.
- [ ] Paths like `/privacy/anything` or `/terms-of-use-x` are still protected (exact-match exclusion).
- [ ] Signed in: both legal pages render inside `AppShell`.
- [ ] The login page shows both links, and they work without signing in.

## Files

- **New:** `src/app/{about,guide,privacy,terms-of-use}/page.tsx`, `src/lib/{about-content,guide-content,legal-content,features}.ts`, `src/components/guide/{GuideSearch,GuideCard,FaqAccordion}.tsx`, `src/components/content/{ContentSection,LegalPage}.tsx`, `src/components/layout/PublicShell.tsx`
- **Changed:** `src/proxy.ts`, `src/app/login/page.tsx`, `src/components/auth/LoginForm.tsx`, `src/app/terms/page.tsx`, `src/components/terms/*` (style), `src/lib/nav.ts`
