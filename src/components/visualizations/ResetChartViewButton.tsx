"use client"

import { Button } from "@chakra-ui/react"
import { LuRotateCcw } from "react-icons/lu"
import { useVisualizationsStore } from "@/stores/visualizations"

export function ResetChartViewButton() {
  const reset = useVisualizationsStore((state) => state.reset)
  return (
    <Button variant="outline" size="sm" onClick={reset}>
      <LuRotateCcw /> Reset Chart View
    </Button>
  )
}
