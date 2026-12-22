import { isVisible, onlyVisible } from "@/lib/features"
import type {
  ContentBlock,
  ContentSectionData,
  PlaceholderValues,
  ResolvedBlock,
  ResolvedSection,
  ResolvedSpan,
  RichText,
} from "@/types/content"

export const ORGANIZATION_FALLBACK = "the organization operating this AniMo deployment"
export const CONTACT_EMAIL_FALLBACK = "your system administrator"
export const LOCATIONS_FALLBACK = "the registered study locations"

const PLACEHOLDER_PATTERN = /\{(locations|organization|contactEmail)\}/g

// Unknown placeholders are left as they are, so a missing value is visible rather than blank.
export function fillPlaceholders(text: string, values: PlaceholderValues): string {
  return text.replace(PLACEHOLDER_PATTERN, (match, key: keyof PlaceholderValues) => values[key] ?? match)
}

export function resolveText(text: RichText, values: PlaceholderValues = {}): ResolvedSpan[] {
  return text
    .map((part) => (typeof part === "string" ? { text: part } : part))
    .filter(isVisible)
    .map(({ text: value, style }) => ({ text: fillPlaceholders(value, values), ...(style && { style }) }))
}

export const toPlainText = (spans: ResolvedSpan[]): string => spans.map((span) => span.text).join("")

function resolveBlock(block: ContentBlock, values: PlaceholderValues): ResolvedBlock {
  if (block.type === "paragraph") return { type: "paragraph", text: resolveText(block.text, values) }
  return {
    type: "list",
    ordered: block.ordered ?? false,
    items: onlyVisible(block.items).map((item) => resolveText(item.text, values)),
  }
}

export function resolveSections(sections: ContentSectionData[], values: PlaceholderValues = {}): ResolvedSection[] {
  return sections.map((section) => ({
    title: fillPlaceholders(section.title, values),
    blocks: onlyVisible(section.blocks).map((block) => resolveBlock(block, values)),
  }))
}

export function legalPlaceholders(organizationName: string | null, contactEmail: string | null): PlaceholderValues {
  return {
    organization: organizationName ?? ORGANIZATION_FALLBACK,
    contactEmail: contactEmail ?? CONTACT_EMAIL_FALLBACK,
  }
}
