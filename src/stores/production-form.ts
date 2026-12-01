import { create } from "zustand"
import type { Irrigation, ProductionRecordRow } from "@/types/production"

export interface ProductionFormValues {
  year: string
  irrigation: Irrigation | ""
  production: string
}

interface ProductionFormState {
  values: ProductionFormValues
  editingId: string | null
  // Bumped on reset; used as a React key so the radio group drops its internal selection.
  resetCount: number
  setField: <K extends keyof ProductionFormValues>(field: K, value: ProductionFormValues[K]) => void
  edit: (record: ProductionRecordRow) => void
  reset: () => void
}

const EMPTY_VALUES: ProductionFormValues = { year: "", irrigation: "", production: "" }

export const useProductionFormStore = create<ProductionFormState>()((set) => ({
  values: EMPTY_VALUES,
  editingId: null,
  resetCount: 0,
  setField: (field, value) => set((state) => ({ values: { ...state.values, [field]: value } })),
  edit: (record) =>
    set({
      editingId: record.id,
      values: { year: String(record.year), irrigation: record.irrigation, production: record.production },
    }),
  reset: () => set((state) => ({ values: EMPTY_VALUES, editingId: null, resetCount: state.resetCount + 1 })),
}))
