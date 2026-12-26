import { usePathname, useRouter } from "next/navigation"
import { useTourStore } from "@/stores/tour"

// Opens the tour at step 1, moving to that step's page first when needed.
export function useOpenTour(): (triggerId: string) => void {
  const router = useRouter()
  const pathname = usePathname()
  const open = useTourStore((state) => state.open)
  const firstRoute = useTourStore((state) => state.steps[0].route)

  return (triggerId) => {
    open(triggerId)
    if (pathname !== firstRoute) router.push(firstRoute)
  }
}
