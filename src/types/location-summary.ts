import type { LocationParts, LocationProfile } from "@/types/location"

// Production totals for one active location, in metric tons. Fields are null when it has no records.
export interface LocationSummary extends LocationParts, LocationProfile {
  id: string
  latestYear: number | null
  latestTotal: number | null
  latestIrrigated: number | null
  latestNonIrrigated: number | null
  averageAnnual: number | null
  recordCount: number
}
