"use client"

import { usePathname, useRouter } from "next/navigation"
import { useCallback } from "react"

// The selected location lives in `?location=`, so the server component can load its records.
export function useLocationParam(): (locationId: string) => void {
  const router = useRouter()
  const pathname = usePathname()

  return useCallback(
    (locationId: string) => {
      router.replace(`${pathname}?location=${encodeURIComponent(locationId)}`, { scroll: false })
    },
    [router, pathname],
  )
}
