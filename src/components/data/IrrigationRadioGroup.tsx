"use client"

import { Field, HStack, RadioGroup } from "@chakra-ui/react"
import { IRRIGATION_LABELS, IRRIGATION_STATUSES, type Irrigation } from "@/types/production"

interface IrrigationRadioGroupProps {
  value: Irrigation | ""
  error?: string
  disabled?: boolean
  onChange: (value: Irrigation) => void
}

function isIrrigation(value: string | null): value is Irrigation {
  return IRRIGATION_STATUSES.some((status) => status === value)
}

export function IrrigationRadioGroup({ value, error, disabled, onChange }: IrrigationRadioGroupProps) {
  return (
    <Field.Root invalid={!!error} required>
      <Field.Label>
        Irrigation Status
        <Field.RequiredIndicator />
      </Field.Label>
      <RadioGroup.Root
        name="irrigation"
        colorPalette="green"
        value={value}
        onValueChange={(details) => {
          if (isIrrigation(details.value)) onChange(details.value)
        }}
        disabled={disabled}
      >
        <HStack gap="6">
          {IRRIGATION_STATUSES.map((status) => (
            <RadioGroup.Item key={status} value={status}>
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>{IRRIGATION_LABELS[status]}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </HStack>
      </RadioGroup.Root>
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  )
}
