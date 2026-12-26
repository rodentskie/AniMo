import {
  createSystem,
  defaultConfig,
  defineConfig,
  defineRecipe,
  defineSlotRecipe,
  defineTextStyles,
  type SystemContext,
} from "@chakra-ui/react"
import type { ThemePreset } from "@/generated/prisma/enums"

// CSS variables set by next/font in the root layout.
export const FONT_VARIABLES = {
  heading: "--font-heading",
  body: "--font-body",
  mono: "--font-mono",
} as const

type Step = "50" | "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900" | "950"
type Scale = Record<Step, string>
type PaletteKey = "solid" | "contrast" | "fg" | "muted" | "subtle" | "emphasized" | "focusRing" | "border"
type ModeValue = { light: string; dark: string }

interface PresetDefinition {
  // Raw scales: hex values, or references such as "{colors.green.500}".
  palettes: Record<"brand" | "accent" | "danger", Scale>
  // colorPalette keys per palette, so `colorPalette="brand"` etc. work on every component.
  paletteSemantics: Record<"brand" | "accent" | "danger", Record<PaletteKey, ModeValue>>
  // App-level semantic tokens. Every preset defines the same keys.
  bg: Record<"DEFAULT" | "canvas" | "surface" | "panel" | "subtle" | "muted" | "emphasized", ModeValue>
  fg: Record<"DEFAULT" | "muted" | "heading", ModeValue>
  border: Record<"DEFAULT" | "subtle", ModeValue>
  // Series colors shared by the production charts.
  chart: Record<"irrigated" | "nonIrrigated" | "actual" | "estimate", ModeValue>
}

const STEPS: Step[] = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"]

const ref = (token: string) => `{colors.${token}}`

function aliasScale(palette: string): Scale {
  return Object.fromEntries(STEPS.map((step) => [step, ref(`${palette}.${step}`)])) as Scale
}

function toTokens(scale: Scale) {
  return Object.fromEntries(Object.entries(scale).map(([step, value]) => [step, { value }]))
}

function toSemantic(values: Record<string, ModeValue>) {
  return Object.fromEntries(
    Object.entries(values).map(([key, { light, dark }]) => [key, { value: { _light: light, _dark: dark } }]),
  )
}

const FOREST_GOLD: PresetDefinition = {
  palettes: {
    brand: {
      "50": "#F1F6F2",
      "100": "#E3EEE6",
      "200": "#C4DCCB",
      "300": "#9CC3A7",
      "400": "#6FA580",
      "500": "#4A8760",
      "600": "#356F4B",
      "700": "#245C3B",
      "800": "#1F4A31",
      "900": "#1B3A2A",
      "950": "#10241A",
    },
    accent: {
      "50": "#FDF8EC",
      "100": "#FAEDCB",
      "200": "#F4DB98",
      "300": "#EDC968",
      "400": "#E6B84A",
      "500": "#D49E2A",
      "600": "#B07D1D",
      "700": "#8A5F18",
      "800": "#6E4C19",
      "900": "#5B3F19",
      "950": "#34220A",
    },
    danger: {
      "50": "#FEF2F2",
      "100": "#FEE2E2",
      "200": "#FECACA",
      "300": "#FCA5A5",
      "400": "#F87171",
      "500": "#EF4444",
      "600": "#B91C1C",
      "700": "#991B1B",
      "800": "#7F1D1D",
      "900": "#63171B",
      "950": "#450A0A",
    },
  },
  paletteSemantics: {
    brand: {
      solid: { light: ref("brand.900"), dark: ref("brand.200") },
      contrast: { light: ref("white"), dark: ref("brand.900") },
      fg: { light: ref("brand.700"), dark: ref("brand.300") },
      muted: { light: ref("brand.200"), dark: ref("brand.700") },
      subtle: { light: ref("brand.100"), dark: ref("brand.800") },
      emphasized: { light: ref("brand.300"), dark: ref("brand.600") },
      focusRing: { light: ref("brand.700"), dark: ref("brand.300") },
      border: { light: ref("brand.900"), dark: ref("brand.300") },
    },
    accent: {
      solid: { light: ref("accent.400"), dark: ref("accent.400") },
      contrast: { light: ref("brand.900"), dark: ref("brand.900") },
      fg: { light: ref("accent.700"), dark: ref("accent.300") },
      muted: { light: ref("accent.200"), dark: ref("accent.800") },
      subtle: { light: ref("accent.100"), dark: ref("accent.900") },
      emphasized: { light: ref("accent.300"), dark: ref("accent.700") },
      focusRing: { light: ref("accent.500"), dark: ref("accent.400") },
      border: { light: ref("accent.500"), dark: ref("accent.400") },
    },
    danger: {
      solid: { light: ref("danger.600"), dark: ref("danger.600") },
      contrast: { light: ref("white"), dark: ref("white") },
      fg: { light: ref("danger.700"), dark: ref("danger.300") },
      muted: { light: ref("danger.200"), dark: ref("danger.800") },
      subtle: { light: ref("danger.100"), dark: ref("danger.900") },
      emphasized: { light: ref("danger.300"), dark: ref("danger.700") },
      focusRing: { light: ref("danger.600"), dark: ref("danger.400") },
      border: { light: ref("danger.600"), dark: ref("danger.400") },
    },
  },
  bg: {
    DEFAULT: { light: "#F7F5EF", dark: ref("brand.950") },
    canvas: { light: "#F7F5EF", dark: ref("brand.950") },
    surface: { light: ref("white"), dark: ref("brand.900") },
    panel: { light: ref("white"), dark: ref("brand.900") },
    subtle: { light: "#F1EEE5", dark: "#153024" },
    muted: { light: "#E7E3D8", dark: "#1F4031" },
    emphasized: { light: "#D9D4C6", dark: "#2E5040" },
  },
  fg: {
    DEFAULT: { light: "#1C2620", dark: "#F7F5EF" },
    muted: { light: "#5C6660", dark: "#B9C2B8" },
    heading: { light: ref("brand.900"), dark: "#F7F5EF" },
  },
  border: {
    DEFAULT: { light: "#E7E3D8", dark: "#2E5040" },
    subtle: { light: "#E7E3D8", dark: "#2E5040" },
  },
  chart: {
    irrigated: { light: ref("brand.700"), dark: ref("brand.300") },
    nonIrrigated: { light: ref("accent.500"), dark: ref("accent.400") },
    actual: { light: ref("brand.900"), dark: ref("brand.300") },
    estimate: { light: ref("accent.500"), dark: ref("accent.400") },
  },
}

// Today's AniMo look: Chakra's green palette on neutral backgrounds, no gold accent.
const CLASSIC: PresetDefinition = {
  palettes: {
    brand: aliasScale("green"),
    accent: aliasScale("green"),
    danger: aliasScale("red"),
  },
  paletteSemantics: Object.fromEntries(
    (["brand", "accent", "danger"] as const).map((name) => {
      const source = name === "danger" ? "red" : "green"
      const values: Record<PaletteKey, ModeValue> = {
        // 700, not Chakra's 600: white on green.600 is only 3.3:1, below WCAG AA.
        solid: { light: ref(`${source}.700`), dark: ref(`${source}.700`) },
        contrast: { light: ref("white"), dark: ref("white") },
        fg: { light: ref(`${source}.700`), dark: ref(`${source}.300`) },
        muted: { light: ref(`${source}.200`), dark: ref(`${source}.800`) },
        subtle: { light: ref(`${source}.100`), dark: ref(`${source}.900`) },
        emphasized: { light: ref(`${source}.300`), dark: ref(`${source}.700`) },
        focusRing: { light: ref(`${source}.600`), dark: ref(`${source}.600`) },
        border: { light: ref(`${source}.600`), dark: ref(`${source}.400`) },
      }
      return [name, values]
    }),
  ) as PresetDefinition["paletteSemantics"],
  bg: {
    DEFAULT: { light: ref("white"), dark: ref("black") },
    canvas: { light: ref("white"), dark: ref("black") },
    surface: { light: ref("white"), dark: ref("gray.950") },
    panel: { light: ref("white"), dark: ref("gray.950") },
    subtle: { light: ref("gray.50"), dark: ref("gray.950") },
    muted: { light: ref("gray.100"), dark: ref("gray.900") },
    emphasized: { light: ref("gray.200"), dark: ref("gray.800") },
  },
  fg: {
    DEFAULT: { light: ref("black"), dark: ref("gray.50") },
    muted: { light: ref("gray.600"), dark: ref("gray.400") },
    heading: { light: ref("black"), dark: ref("gray.50") },
  },
  border: {
    DEFAULT: { light: ref("gray.200"), dark: ref("gray.800") },
    subtle: { light: ref("gray.100"), dark: ref("gray.900") },
  },
  // Classic has no gold accent, so non-irrigated and estimates keep the original orange.
  chart: {
    irrigated: { light: ref("green.600"), dark: ref("green.400") },
    nonIrrigated: { light: ref("orange.500"), dark: ref("orange.400") },
    actual: { light: ref("green.600"), dark: ref("green.400") },
    estimate: { light: ref("orange.500"), dark: ref("orange.400") },
  },
}

const textStyles = defineTextStyles({
  eyebrow: { value: { fontSize: "sm", fontWeight: "medium", color: "brand.fg" } },
  sectionTitle: {
    value: {
      fontFamily: "heading",
      fontWeight: "800",
      fontSize: { base: "4xl", md: "5xl" },
      lineHeight: "1.1",
      color: "fg.heading",
    },
  },
})

const buttonRecipe = defineRecipe({
  base: { colorPalette: "brand" },
  variants: {
    variant: {
      outline: { bg: "bg.surface", borderColor: "colorPalette.border" },
    },
  },
})

const cardRecipe = defineSlotRecipe({
  slots: ["root", "header", "body", "footer", "title", "description"],
  base: {
    root: { borderRadius: "xl" },
    title: { fontFamily: "heading", fontWeight: "bold" },
  },
  variants: {
    size: {
      md: { root: { "--card-padding": "spacing.8" } },
    },
    variant: {
      outline: { root: { bg: "bg.surface", borderColor: "border.subtle" } },
      elevated: { root: { bg: "bg.surface", borderWidth: "1px", borderColor: "border.subtle", boxShadow: "xs" } },
    },
  },
})

const breadcrumbRecipe = defineSlotRecipe({
  slots: ["root", "list", "link", "currentLink", "separator", "item", "ellipsis"],
  base: {
    link: { color: "fg.muted" },
    separator: { color: "fg.muted" },
    currentLink: { color: "fg.heading", fontWeight: "medium" },
  },
})

const headingRecipe = defineRecipe({
  base: { fontFamily: "heading", fontWeight: "bold" },
})

function buildSystem(preset: PresetDefinition): SystemContext {
  const config = defineConfig({
    globalCss: {
      // Printing (e.g. the report): small page margins, white paper, and exact colors for tiles and badges.
      "@page": { margin: "12mm" },
      html: { colorPalette: "brand", _print: { bg: "white", printColorAdjust: "exact" } },
      body: { _print: { bg: "white" } },
    },
    theme: {
      tokens: {
        colors: {
          brand: toTokens(preset.palettes.brand),
          accent: toTokens(preset.palettes.accent),
          danger: toTokens(preset.palettes.danger),
        },
        fonts: {
          heading: { value: `var(${FONT_VARIABLES.heading}), sans-serif` },
          body: { value: `var(${FONT_VARIABLES.body}), sans-serif` },
          mono: { value: `var(${FONT_VARIABLES.mono}), monospace` },
        },
      },
      semanticTokens: {
        colors: {
          brand: toSemantic(preset.paletteSemantics.brand),
          accent: toSemantic(preset.paletteSemantics.accent),
          danger: toSemantic(preset.paletteSemantics.danger),
          bg: toSemantic(preset.bg),
          fg: toSemantic(preset.fg),
          border: toSemantic(preset.border),
          chart: toSemantic(preset.chart),
        },
      },
      textStyles,
      recipes: { button: buttonRecipe, heading: headingRecipe },
      slotRecipes: { card: cardRecipe, breadcrumb: breadcrumbRecipe },
    },
  })
  return createSystem(defaultConfig, config)
}

export const THEME_SYSTEMS: Record<ThemePreset, SystemContext> = {
  FOREST_GOLD: buildSystem(FOREST_GOLD),
  CLASSIC: buildSystem(CLASSIC),
}

export interface ThemePresetOption {
  value: ThemePreset
  label: string
  description: string
  // Resolved light-mode colors for the picker preview: primary, accent, background.
  swatches: string[]
}

function swatches(system: SystemContext, preset: PresetDefinition): string[] {
  const { brand, accent } = preset.paletteSemantics
  return [brand.solid.light, accent.solid.light, preset.bg.canvas.light].map((value) => {
    const path = value.match(/^\{(.+)\}$/)?.[1]
    return path ? (system.token(path) ?? value) : value
  })
}

export const THEME_PRESET_OPTIONS: ThemePresetOption[] = [
  {
    value: "FOREST_GOLD",
    label: "Forest & Gold",
    description: "Forest green, gold accent and a cream background.",
    swatches: swatches(THEME_SYSTEMS.FOREST_GOLD, FOREST_GOLD),
  },
  {
    value: "CLASSIC",
    label: "Classic",
    description: "The original AniMo green on neutral backgrounds.",
    swatches: swatches(THEME_SYSTEMS.CLASSIC, CLASSIC),
  },
]
