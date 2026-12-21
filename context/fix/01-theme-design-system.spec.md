# Fix UI 01 - Theme, Design System & App Settings

## Overview

Two parts:

1. **Design system:** replace Chakra's `defaultSystem` with a custom AniMo theme that matches the client's prototype: forest green, gold accent, cream background, Montserrat headings and monospace numbers. Every later UI spec builds on these tokens.
2. **App settings:** admins can configure the theme in the app (**Settings → Appearance**). They pick a theme preset and the default color mode. The client's look (**Forest & Gold, light mode**) is the default. The same settings record also holds the organization name and privacy contact used by the legal pages (spec 10).

Tag: **UI** + **API** + **schema** + **IAM**. Ref: every screenshot.

Depends on: nothing. See [00 overview](00-ui-enhancement-overview.spec.md).

> The client chose **light mode as the default**. This overrides "dark mode first" in `coding-standards.md` for this deployment; both modes must still work. **The mascot stays** (see spec 03).

## Requirements

### 1. Theme presets (`src/lib/theme.ts`)

- Build one system per preset with `createSystem(defaultConfig, config)` and export them as `THEME_SYSTEMS: Record<ThemePreset, SystemContext>`.
- Every preset defines the **same semantic tokens**, so components never depend on the preset.

| Preset        | Default | Look                                                                          |
| ------------- | ------- | ----------------------------------------------------------------------------- |
| `FOREST_GOLD` | ✅      | The client's prototype (tokens below).                                        |
| `CLASSIC`     |         | Today's AniMo look: Chakra green palette, neutral background, no gold accent. |

### 2. Color tokens (`FOREST_GOLD`)

| Token                | Light (approx., from screenshots) | Used for                                                         |
| -------------------- | --------------------------------- | ---------------------------------------------------------------- |
| `brand.900` (forest) | `#1B3A2A`                         | Primary buttons, footer, tour header, dark panels                |
| `brand.700`          | `#245C3B`                         | Active nav underline, links, chart primary line                  |
| `brand.100` (mint)   | `#E3EEE6`                         | Icon tiles, selected cards, banner background                    |
| `accent.400` (gold)  | `#E6B84A`                         | Hero CTA, eyebrow on dark bg, step badge, forecast line, non-irrigated series |
| `danger.600`         | `#B91C1C`                         | Negative YoY bars                                                |
| `bg.canvas` (cream)  | `#F7F5EF`                         | Page background                                                  |
| `bg.surface`         | `#FFFFFF`                         | Cards                                                            |
| `border.subtle`      | `#E7E3D8`                         | Card borders                                                     |

- Define them as **semantic tokens** with `_dark` values: forest becomes the background, cream becomes the text, gold stays as the accent.

### 3. Typography

Load the fonts with `next/font/google` in `src/app/layout.tsx` and expose them as CSS variables used by the `fonts` tokens of every preset.

| Token     | Font            | Weights   | Used for                                          |
| --------- | --------------- | --------- | ------------------------------------------------- |
| `heading` | Montserrat      | 700, 800  | Page/section titles, card titles                  |
| `body`    | Noto Sans       | 400–600   | Everything else                                   |
| `mono`    | JetBrains Mono  | 400, 600  | MT values, years, model params, table numbers     |

### 4. Component recipes

- **Card**: `bg.surface`, 1px `border.subtle`, radius `xl` (~16px), padding `8`, no heavy shadow.
- **Button**: `solid` = forest bg / white text; `outline` = surface bg / forest border; `subtle` = mint bg / forest text; `accent` = gold bg / forest text.
- **Eyebrow** text style: `sm`, medium, `brand.700` ("Platform Capabilities", "Geographic Focus", …).
- **Section title** text style: Montserrat 800, `4xl`–`5xl`, `brand.900`.
- **Breadcrumb** style: muted "Home /" + current page in `brand.900`.

### 5. Schema: `AppSetting` → `app_settings`

```prisma
enum ThemePreset {
  FOREST_GOLD
  CLASSIC
}

enum ColorModeDefault {
  LIGHT
  DARK
  SYSTEM
}

model AppSetting {
  id                  Int              @id @default(1) // singleton row
  themePreset         ThemePreset      @default(FOREST_GOLD)
  defaultColorMode    ColorModeDefault @default(LIGHT)
  organizationName    String?          // shown in Privacy Policy / Terms of Use, max 150
  privacyContactEmail String?          // shown in Privacy Policy / Terms of Use
  updatedAt           DateTime         @updatedAt

  @@map("app_settings")
}
```

- Create the migration with `--create-only`, then edit it to:
  - insert the singleton row (`INSERT INTO app_settings (id, "updatedAt") VALUES (1, now()) ON CONFLICT DO NOTHING`);
  - add the **audit trigger** to `app_settings` (configuration changes are audited; `recordId` = `id`).
- `prisma/seed.ts` upserts the row with the defaults (it never overwrites values that already exist).
- Update [database-schema.md](../database-schema.md): model, overview table (new **Settings** area), audited tables list.

### 6. IAM

- New resource **`app`** with the action **`ManageSettings`**. Add it to [iam.ts](../../src/lib/iam.ts) and to the resources table in `database-schema.md`.
- Only Admin has it (through `*`). No seed or policy migration is needed.
- **Reading** the settings needs no permission. Every signed-in page uses them to render.

### 7. Reading the settings

- `src/lib/app-settings.ts` (`server-only`): `getAppSettings()`, wrapped in React `cache()`. It falls back to the defaults when the row is missing.
- `src/app/layout.tsx`: read the settings and pass `system={THEME_SYSTEMS[themePreset]}` and `defaultTheme` (`light` / `dark` / `system`, with `enableSystem` for SYSTEM) to [provider.tsx](../../src/components/ui/provider.tsx). Today it hard-codes `defaultTheme="dark"`.
- Users can still switch modes with `ColorModeButton`. Their choice is stored per browser by `next-themes` and wins over the app default.

### 8. Settings → Appearance (`/settings/appearance`)

- `requirePermission("app:ManageSettings")`. A card on the Settings page links to it, shown only with that permission.
- **Theme preset:** radio cards, each with a name and a swatch preview (primary, accent, background).
- **Default color mode:** a segmented control: Light · Dark · System.
- **Organization:** Organization name and Privacy contact email (optional; Zod: trimmed, max 150; valid email).
- **Save** → action `updateAppSettings` in `src/actions/app-settings.ts`. It uses Zod and `withAuditUser`, returns `{ success, data, error }`, and calls `revalidatePath("/", "layout")`. Success toast.

## Acceptance

- [ ] No hard-coded hex values in components; all colors come from tokens.
- [ ] A fresh database shows Forest & Gold in light mode. Switching to Classic or Dark in Settings changes the app for every user who hasn't picked a personal mode.
- [ ] Text and buttons meet WCAG AA contrast in both modes, for both presets.
- [ ] Non-admins get 403 on `/settings/appearance`, and the action rejects them.
- [ ] Changes to `app_settings` appear in the audit log.
- [ ] `npm run db:status` is clean.

## Files

- **New:** `src/lib/theme.ts`, `src/lib/app-settings.ts`, `src/actions/app-settings.ts`, `src/types/app-settings.ts`, `src/app/settings/appearance/page.tsx`, `src/components/settings/AppearanceForm.tsx`, migration
- **Changed:** `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/iam.ts`, `src/components/ui/provider.tsx`, `src/app/layout.tsx`, `src/app/settings/page.tsx`, `context/database-schema.md`
