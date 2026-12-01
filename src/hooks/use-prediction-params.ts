"use client"

import { usePathname, useRouter } from "next/navigation"
import { useCallback } from "react"
import type { PredictionParams } from "@/types/prediction"

// Location and irrigation live in the URL, so the server component loads the matching prediction.
export function usePredictionParams(): (params: PredictionParams) => void {
  const router = useRouter()
  const pathname = usePathname()

  return useCallback(
    ({ location, irrigation }: PredictionParams) => {
      const query = new URLSearchParams({ location, irrigation })
      router.replace(`${pathname}?${query.toString()}`, { scroll: false })
    },
    [router, pathname],
  )
}
