"use client"

import { createListCollection, Field, Portal, Select } from "@chakra-ui/react"
import { useMemo } from "react"

export interface LocationOption {
  value: string
  label: string
}

interface LocationSelectProps {
  options: LocationOption[]
  value: string
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
}

export function LocationSelect({ options, value, error, disabled, onChange }: LocationSelectProps) {
  const collection = useMemo(() => createListCollection({ items: options }), [options])

  return (
    <Field.Root invalid={!!error} required>
      <Select.Root
        collection={collection}
        value={value ? [value] : []}
        onValueChange={(details) => onChange(details.value[0] ?? "")}
        disabled={disabled}
      >
        <Select.HiddenSelect name="locationId" />
        <Select.Label>
          Select Province
          <Field.RequiredIndicator />
        </Select.Label>
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder="Select a province" />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner>
            <Select.Content>
              {collection.items.map((item) => (
                <Select.Item item={item} key={item.value}>
                  {item.label}
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  )
}
