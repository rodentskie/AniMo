import type { MapPoint } from "@/lib/geo/philippines"

export type LabelSide = "left" | "right"

export interface LabelInput extends MapPoint {
  id: string
  text: string
}

interface Rect {
  left: number
  right: number
  top: number
  bottom: number
}

// Rough sizes as percentages of a ~300 x 520 px map, between its phone and desktop sizes.
const CHAR_WIDTH = 2.2
const LABEL_PADDING = 9
const LABEL_HEIGHT = 4
const DOT_SIZE = { width: 5, height: 3 } as const
const CALLOUT_SIZE = { width: 54, height: 9 } as const

function labelRect({ x, y, text }: LabelInput, side: LabelSide): Rect {
  const width = text.length * CHAR_WIDTH + LABEL_PADDING
  const top = y - LABEL_HEIGHT / 2
  const bottom = y + LABEL_HEIGHT / 2
  return side === "right" ? { left: x, right: x + width, top, bottom } : { left: x - width, right: x, top, bottom }
}

const centeredRect = ({ x, y }: MapPoint, { width, height }: { width: number; height: number }): Rect => ({
  left: x - width / 2,
  right: x + width / 2,
  top: y - height / 2,
  bottom: y + height / 2,
})

const overlaps = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

// Picks a side for each label so labels stay on the map and don't cover each other, another marker's dot
// or the selected marker's callout.
// A label with no free side is left out; its marker still shows as a dot.
export function layoutLabels(
  labels: LabelInput[],
  selected?: { dot: MapPoint; callout: MapPoint },
): Map<string, LabelSide> {
  const placed: Rect[] = selected
    ? [centeredRect(selected.dot, DOT_SIZE), centeredRect(selected.callout, CALLOUT_SIZE)]
    : []
  const sides = new Map<string, LabelSide>()
  for (const label of labels) {
    const otherDots = labels.filter((other) => other !== label).map((other) => centeredRect(other, DOT_SIZE))
    const obstacles = [...placed, ...otherDots]
    for (const side of ["right", "left"] as const) {
      const rect = labelRect(label, side)
      if (rect.left < 0 || rect.right > 100 || obstacles.some((other) => overlaps(rect, other))) continue
      placed.push(rect)
      sides.set(label.id, side)
      break
    }
  }
  return sides
}
