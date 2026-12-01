"use client"

import { Field, NativeSelect } from "@chakra-ui/react"
import { TEST_SIZE_OPTIONS, type TestSize } from "@/types/evaluation"

interface TestSizeSelectProps {
  value: TestSize
  disabled?: boolean
  onChange: (value: TestSize) => void
}

export function TestSizeSelect({ value, disabled, onChange }: TestSizeSelectProps) {
  return (
    <Field.Root disabled={disabled}>
      <Field.Label>Test Size</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          name="testSize"
          value={value}
          onChange={(event) => {
            const size = TEST_SIZE_OPTIONS.find((option) => option === Number(event.currentTarget.value))
            if (size) onChange(size)
          }}
        >
          {TEST_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              Last {size} years
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <Field.HelperText>Years held out to test the model.</Field.HelperText>
    </Field.Root>
  )
}
