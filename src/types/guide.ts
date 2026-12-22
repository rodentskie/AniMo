import type { ResolvedSpan } from "@/types/content"

// Guide content after feature gating, passed from the server page to the client search.
export interface GuideCardData {
  // "01", "02", … numbered after hidden cards are removed.
  number: string
  title: string
  text: ResolvedSpan[]
}

export interface FaqData {
  id: string
  question: string
  answer: ResolvedSpan[]
}
