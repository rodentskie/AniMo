"use client"

import { Field, Grid, NumberInput } from "@chakra-ui/react"

interface YearRangeFieldsProps {
  from: string
  to: string
  min: number
  max: number
  disabled?: boolean
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
}

interface YearInputProps {
  label: string
  value: string
  min: number
  max: number
  disabled?: boolean
  onChange: (value: string) => void
}

function YearInput({ label, value, min, max, disabled, onChange }: YearInputProps) {
  return (
    <Field.Root required>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      <NumberInput.Root
        value={value}
        min={min}
        max={max}
        step={1}
        formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
        onValueChange={(details) => onChange(details.value)}
        disabled={disabled}
        width="full"
      >
        <NumberInput.Control />
        <NumberInput.Input />
      </NumberInput.Root>
    </Field.Root>
  )
}

export function YearRangeFields({ from, to, min, max, disabled, onFromChange, onToChange }: YearRangeFieldsProps) {
  return (
    <Grid templateColumns="repeat(2, minmax(0, 1fr))" gap="3">
      <YearInput label="Historical Start Year" value={from} min={min} max={max} disabled={disabled} onChange={onFromChange} />
      <YearInput label="Historical End Year" value={to} min={min} max={max} disabled={disabled} onChange={onToChange} />
    </Grid>
  )
}
