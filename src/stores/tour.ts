import { create } from "zustand"
import { TOUR_STEPS, visibleTourSteps, type TourStep } from "@/lib/tour-steps"

const SEEN_KEY = "animo.tour.seen"

interface TourState {
  isOpen: boolean
  // Index into `steps`.
  step: number
  // The steps this user may see.
  steps: TourStep[]
  // data-tour-trigger id of the button that opened the tour, so focus can return to it.
  triggerId: string | null
  setPermissions: (permissions: string[]) => void
  open: (triggerId?: string) => void
  next: () => void
  back: () => void
  close: () => void
}

// Storage can be blocked by the browser; treat the tour as seen then, so it never nags on every visit.
export function isTourSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1"
  } catch {
    return true
  }
}

function markTourSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1")
  } catch {
    // Nothing to do: isTourSeen() already covers blocked storage.
  }
}

export const useTourStore = create<TourState>()((set) => ({
  isOpen: false,
  step: 0,
  steps: TOUR_STEPS,
  triggerId: null,
  setPermissions: (permissions) => set({ steps: visibleTourSteps(permissions) }),
  // Marked on open as well as on close, so reloading mid-tour doesn't auto-open it again.
  open: (triggerId) => {
    markTourSeen()
    set({ isOpen: true, step: 0, triggerId: triggerId ?? null })
  },
  next: () => set((state) => ({ step: Math.min(state.step + 1, state.steps.length - 1) })),
  back: () => set((state) => ({ step: Math.max(state.step - 1, 0) })),
  close: () => {
    markTourSeen()
    set({ isOpen: false })
  },
}))
