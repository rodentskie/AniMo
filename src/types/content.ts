import type { FeatureGated } from "@/lib/features"

export type SpanStyle = "strong" | "em" | "code"

export interface Span extends FeatureGated {
  text: string
  style?: SpanStyle
}

// A sentence or paragraph: plain strings and styled or feature-gated spans.
export type RichText = (string | Span)[]

// Rich text after feature gating and placeholder filling, ready to render or search.
export interface ResolvedSpan {
  text: string
  style?: SpanStyle
}

export interface ListItem extends FeatureGated {
  text: RichText
}

export type ContentBlock =
  | ({ type: "paragraph"; text: RichText } & FeatureGated)
  | ({ type: "list"; ordered?: boolean; items: ListItem[] } & FeatureGated)

export interface ContentSectionData {
  title: string
  blocks: ContentBlock[]
}

export type ResolvedBlock =
  | { type: "paragraph"; text: ResolvedSpan[] }
  | { type: "list"; ordered: boolean; items: ResolvedSpan[][] }

export interface ResolvedSection {
  title: string
  blocks: ResolvedBlock[]
}

export type Placeholder = "locations" | "organization" | "contactEmail"

export type PlaceholderValues = Partial<Record<Placeholder, string>>
