"use client"

import { Slider } from "@chakra-ui/react"
import { HORIZON_MARKS, HORIZON_MAX, HORIZON_MIN } from "@/types/prediction"

interface HorizonSliderProps {
  value: number
  disabled?: boolean
  onChange: (value: number) => void
}

const MARKS = HORIZON_MARKS.map((years) => ({ value: years, label: years === 1 ? "1 yr" : `${years} yrs` }))

export function HorizonSlider({ value, disabled, onChange }: HorizonSliderProps) {
  return (
    <Slider.Root
      colorPalette="brand"
      min={HORIZON_MIN}
      max={HORIZON_MAX}
      step={1}
      value={[value]}
      onValueChange={(details) => onChange(details.value[0] ?? value)}
      disabled={disabled}
      pb="6"
    >
      <Slider.Label>Estimation Horizon (Future Years: {value})</Slider.Label>
      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumbs />
        <Slider.Marks marks={MARKS} />
      </Slider.Control>
    </Slider.Root>
  )
}
