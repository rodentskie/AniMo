import { useEffect, useState } from "react"

const POLL_MS = 100
const POLL_TIMEOUT_MS = 2000

// Hidden elements (e.g. the desktop nav on a phone) have no boxes and don't count.
export function findVisible(selector: string): HTMLElement | null {
  const elements = document.querySelectorAll<HTMLElement>(selector)
  return [...elements].find((element) => element.getClientRects().length > 0) ?? null
}

interface FoundTarget {
  id: string
  element: HTMLElement
}

// Waits for the element marked data-tour={id} to mount. Null while waiting or when it never appears.
export function useTourTarget(id: string | null): HTMLElement | null {
  const [found, setFound] = useState<FoundTarget | null>(null)

  useEffect(() => {
    if (!id) return
    const startedAt = Date.now()
    let timer: ReturnType<typeof setTimeout>

    const poll = () => {
      const element = findVisible(`[data-tour="${id}"]`)
      if (element) setFound({ id, element })
      else if (Date.now() - startedAt < POLL_TIMEOUT_MS) timer = setTimeout(poll, POLL_MS)
    }
    timer = setTimeout(poll, 0)

    return () => {
      clearTimeout(timer)
      setFound(null)
    }
  }, [id])

  return found && found.id === id ? found.element : null
}
