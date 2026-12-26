"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { isTourSeen, useTourStore } from "@/stores/tour"

interface TourProviderProps {
  // The tour permissions the signed-in user holds.
  permissions: string[]
}

// Rendered by AppShell on every signed-in page. The modal itself lives in the root layout,
// because AppShell remounts on each navigation and the tour has to survive that.
export function TourProvider({ permissions }: TourProviderProps) {
  const pathname = usePathname()
  const setPermissions = useTourStore((state) => state.setPermissions)
  const open = useTourStore((state) => state.open)
  const permissionKey = permissions.join(",")

  useEffect(() => {
    setPermissions(permissionKey.split(","))
  }, [permissionKey, setPermissions])

  useEffect(() => {
    if (pathname === "/" && !isTourSeen()) open()
  }, [pathname, open])

  return null
}
