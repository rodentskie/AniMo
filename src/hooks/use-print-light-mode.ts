"use client"

import { useEffect } from "react"

// Prints in light mode: dark-mode text would be unreadable on white paper. The class and
// color-scheme on <html> are swapped only while printing (Ctrl+P too); the saved preference stays.
export function usePrintLightMode(): void {
  useEffect(() => {
    const root = document.documentElement
    let wasDark = false

    // A second `beforeprint` before `afterprint` must not forget that the page was dark.
    const before = () => {
      if (!root.classList.replace("dark", "light")) return
      wasDark = true
      root.style.colorScheme = "light"
    }
    const after = () => {
      if (!wasDark) return
      root.classList.replace("light", "dark")
      root.style.colorScheme = "dark"
      wasDark = false
    }

    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    return () => {
      after()
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [])
}
