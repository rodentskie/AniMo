import { create } from "zustand"
import type { IrrigationFilter, TrendChartType } from "@/types/charts"

interface VisualizationsState {
  // Locations switched off; empty means every location is on.
  excludedLocationIds: string[]
  irrigation: IrrigationFilter
  // null means the edge of the data range.
  fromYear: number | null
  toYear: number | null
  trendChartType: TrendChartType
  // Bumped on reset; used as a React key so the brush zoom and year inputs start over.
  resetCount: number
  toggleLocation: (locationId: string, allLocationIds: string[]) => void
  setIrrigation: (irrigation: IrrigationFilter) => void
  setFromYear: (year: number) => void
  setToYear: (year: number) => void
  setTrendChartType: (type: TrendChartType) => void
  reset: () => void
}

const DEFAULTS = {
  excludedLocationIds: [],
  irrigation: "ALL",
  fromYear: null,
  toYear: null,
  trendChartType: "line",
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
  reset: () => set((state) => ({ ...DEFAULTS, resetCount: state.resetCount + 1 })),
}))
