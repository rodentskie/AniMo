"use client"

import { createListCollection, Field, Portal, Select } from "@chakra-ui/react"
import { SERIES_IRRIGATIONS, SERIES_LABELS, type SeriesIrrigation } from "@/types/production"

interface IrrigationSelectProps {
  value: SeriesIrrigation
  disabled?: boolean
  onChange: (value: SeriesIrrigation) => void
}

const COLLECTION = createListCollection({
  items: SERIES_IRRIGATIONS.map((status) => ({ value: status, label: SERIES_LABELS[status] })),
})

function isSeriesIrrigation(value: string | undefined): value is SeriesIrrigation {
  return SERIES_IRRIGATIONS.some((status) => status === value)
}

export function IrrigationSelect({ value, disabled, onChange }: IrrigationSelectProps) {
  return (
    <Field.Root required>
      <Select.Root
        collection={COLLECTION}
        value={[value]}
        onValueChange={(details) => {
          const next = details.value[0]
          if (isSeriesIrrigation(next)) onChange(next)
        }}
        disabled={disabled}
      >
        <Select.HiddenSelect name="irrigation" />
        <Select.Label>
          Irrigation Status
          <Field.RequiredIndicator />
        </Select.Label>
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder="Select irrigation status" />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content>
              {COLLECTION.items.map((item) => (
                <Select.Item item={item} key={item.value}>
                  {item.label}
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
    </Field.Root>
  )
}
