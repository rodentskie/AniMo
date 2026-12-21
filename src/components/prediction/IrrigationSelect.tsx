"use client"

import { createListCollection, Field, Portal, Select } from "@chakra-ui/react"
import { IRRIGATION_LABELS, IRRIGATION_STATUSES, type Irrigation } from "@/types/production"

interface IrrigationSelectProps {
  value: Irrigation
  disabled?: boolean
  onChange: (value: Irrigation) => void
}

const COLLECTION = createListCollection({
  items: IRRIGATION_STATUSES.map((status) => ({ value: status, label: IRRIGATION_LABELS[status] })),
})

function isIrrigation(value: string | undefined): value is Irrigation {
  return IRRIGATION_STATUSES.some((status) => status === value)
}

export function IrrigationSelect({ value, disabled, onChange }: IrrigationSelectProps) {
  return (
    <Field.Root required>
      <Select.Root
        collection={COLLECTION}
        value={[value]}
        onValueChange={(details) => {
          const next = details.value[0]
          if (isIrrigation(next)) onChange(next)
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
