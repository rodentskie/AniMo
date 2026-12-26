"use client"

import { Button, Card, Field, Grid, NativeSelect, NumberInput, Stack, Text, Wrap } from "@chakra-ui/react"
import { Fragment } from "react"
import { LuCheck } from "react-icons/lu"
import { useVisualizationsStore } from "@/stores/visualizations"
import {
  IRRIGATION_FILTER_LABELS,
  IRRIGATION_FILTERS,
  isIrrigationFilter,
  type LocationChip,
  type YearRange,
} from "@/types/charts"

interface VisualizationFiltersProps {
  locations: LocationChip[]
  bounds: YearRange
  range: YearRange
}

function LocationChips({ locations }: { locations: LocationChip[] }) {
  const excluded = useVisualizationsStore((state) => state.excludedLocationIds)
  const toggleLocation = useVisualizationsStore((state) => state.toggleLocation)
  const allIds = locations.map((location) => location.id)

  return (
    <Stack gap="2">
      <Text textStyle="sm" fontWeight="medium">
        Select Locations
      </Text>
      <Wrap gap="2">
        {locations.map((location) => {
          const on = !excluded.includes(location.id)
          return (
            <Button
              key={location.id}
              size="xs"
              rounded="full"
              variant={on ? "solid" : "outline"}
              aria-pressed={on}
              onClick={() => toggleLocation(location.id, allIds)}
            >
              {on && <LuCheck />}
              {location.label}
            </Button>
          )
        })}
      </Wrap>
    </Stack>
  )
}

function IrrigationField() {
  const irrigation = useVisualizationsStore((state) => state.irrigation)
  const setIrrigation = useVisualizationsStore((state) => state.setIrrigation)

  return (
    <Field.Root>
      <Field.Label>Irrigation Status</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={irrigation}
          onChange={(event) => {
            const value = event.currentTarget.value
            if (isIrrigationFilter(value)) setIrrigation(value)
          }}
        >
          {IRRIGATION_FILTERS.map((option) => (
            <option key={option} value={option}>
              {IRRIGATION_FILTER_LABELS[option]}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  )
}

interface YearFieldProps {
  label: string
  value: number
  min: number
  max: number
  onCommit: (year: number) => void
}

// Uncontrolled while typing; only whole years inside [min, max] reach the store, and blur clamps.
function YearField({ label, value, min, max, onCommit }: YearFieldProps) {
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NumberInput.Root
        defaultValue={String(value)}
        min={min}
        max={max}
        step={1}
        formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
        onValueChange={({ valueAsNumber }) => {
          if (Number.isInteger(valueAsNumber) && valueAsNumber >= min && valueAsNumber <= max) onCommit(valueAsNumber)
        }}
        width="full"
      >
        <NumberInput.Control />
        <NumberInput.Input />
      </NumberInput.Root>
    </Field.Root>
  )
}

export function VisualizationFilters({ locations, bounds, range }: VisualizationFiltersProps) {
  const resetCount = useVisualizationsStore((state) => state.resetCount)
  const setFromYear = useVisualizationsStore((state) => state.setFromYear)
  const setToYear = useVisualizationsStore((state) => state.setToYear)

  return (
    <Card.Root data-tour="viz-filters">
      <Card.Body>
        <Stack gap="5">
          <LocationChips locations={locations} />
          <Grid templateColumns={{ base: "1fr", md: "2fr 1fr 1fr" }} gap="4">
            <IrrigationField />
            <Fragment key={resetCount}>
              <YearField label="From Year" value={range.from} min={bounds.from} max={range.to} onCommit={setFromYear} />
              <YearField label="To Year" value={range.to} min={range.from} max={bounds.to} onCommit={setToYear} />
            </Fragment>
          </Grid>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
