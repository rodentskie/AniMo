import { create } from "zustand"
import type { IrrigationFilter, TrendChartType } from "@/types/charts"
import type { Irrigation } from "@/types/production"

interface VisualizationsState {
  // Locations switched off; empty means every location is on.
  excludedLocationIds: string[]
  irrigation: IrrigationFilter
  // null means the edge of the data range.
  fromYear: number | null
  toYear: number | null
  trendChartType: TrendChartType
  // Status for "Historical vs. Estimated" while the irrigation filter is "All".
  estimateIrrigation: Irrigation
  // Bumped on reset; used as a React key so the brush zoom and year inputs start over.
  resetCount: number
  toggleLocation: (locationId: string, allLocationIds: string[]) => void
  setIrrigation: (irrigation: IrrigationFilter) => void
  setFromYear: (year: number) => void
  setToYear: (year: number) => void
  setTrendChartType: (type: TrendChartType) => void
  setEstimateIrrigation: (irrigation: Irrigation) => void
  reset: () => void
}

const DEFAULTS = {
  excludedLocationIds: [],
  irrigation: "ALL",
  fromYear: null,
  toYear: null,
  trendChartType: "line",
  estimateIrrigation: "IRRIGATED",
} satisfies Partial<VisualizationsState>

export const useVisualizationsStore = create<VisualizationsState>()((set) => ({
  ...DEFAULTS,
  resetCount: 0,
  toggleLocation: (locationId, allLocationIds) =>
    set((state) => {
      const excluded = new Set(state.excludedLocationIds)
      if (excluded.has(locationId)) {
        excluded.delete(locationId)
      } else {
        // At least one location stays on.
        const remaining = allLocationIds.filter((id) => id !== locationId && !excluded.has(id))
        if (remaining.length === 0) return state
        excluded.add(locationId)
      }
      return { excludedLocationIds: [...excluded] }
    }),
  setIrrigation: (irrigation) => set({ irrigation }),
  setFromYear: (fromYear) => set({ fromYear }),
  setToYear: (toYear) => set({ toYear }),
  setTrendChartType: (trendChartType) => set({ trendChartType }),
  setEstimateIrrigation: (estimateIrrigation) => set({ estimateIrrigation }),
  reset: () => set((state) => ({ ...DEFAULTS, resetCount: state.resetCount + 1 })),
}))
