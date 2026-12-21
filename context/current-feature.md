# Current Feature: Theme, Design System & App Settings

Spec: `context/fix/01-theme-design-system.spec.md` (part of `00-ui-enhancement-overview.spec.md`)

## Status

In Progress

## Goals

- `src/lib/theme.ts`: `THEME_SYSTEMS` with `FOREST_GOLD` (default, client prototype) and `CLASSIC` (today's look) presets, both defining the same semantic tokens with `_dark` values
- Forest & Gold color tokens (forest, mint, gold, danger, cream canvas, surface, subtle border)
- Fonts via `next/font/google`: Montserrat (heading), Noto Sans (body), JetBrains Mono (mono), exposed as CSS variables
- Recipes: Card, Button (`solid`, `outline`, `subtle`, `accent`), Eyebrow and Section title text styles, Breadcrumb style
- Schema: `AppSetting` → `app_settings` singleton (theme preset, default color mode, organization name, privacy contact email); migration inserts the row and adds the audit trigger; seed upserts without overwriting
- IAM: new `app` resource with `ManageSettings` (Admin only, through `*`)
- `getAppSettings()` (cached, falls back to defaults); root layout passes the preset system and default color mode to the provider
- `/settings/appearance` page (requires `app:ManageSettings`) with preset radio cards, color-mode segmented control, organization fields; `updateAppSettings` action (Zod, `withAuditUser`, `{ success, data, error }`, revalidate layout, toast)
- `database-schema.md` updated (model, Settings area, audited tables, IAM resource)

## Notes

- Client default is light mode, overriding "dark mode first" for this deployment; both modes must work. The mascot stays.
- Reading settings needs no permission
- Users' own `ColorModeButton` choice (next-themes, per browser) wins over the app default
- Acceptance: no hard-coded hex in components; fresh DB shows Forest & Gold light; WCAG AA contrast in both modes/presets; non-admins get 403 and the action rejects them; `app_settings` changes are audited; `npm run db:status` clean
- Build order and decisions: see `context/fix/00-ui-enhancement-overview.spec.md`
