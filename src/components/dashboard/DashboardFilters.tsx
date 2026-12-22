"use client"

import { Button, Card, Field, Grid, HStack, NativeSelect } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type ChangeEvent } from "react"
import { LuFilter, LuRotateCcw } from "react-icons/lu"
import { dashboardHref, DASHBOARD_PATH } from "@/lib/dashboard"
import { IRRIGATION_FILTER_LABELS, IRRIGATION_FILTERS, isIrrigationFilter, type LocationChip, type YearRange } from "@/types/charts"
import type { DashboardFilterValues } from "@/types/dashboard"

const ALL_LOCATIONS = ""

interface DashboardFiltersProps {
  locations: LocationChip[]
  bounds: YearRange
  // The filters the page was rendered with; the page remounts this component when they change.
  initial: DashboardFilterValues
}

interface SelectFieldProps {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field value={value} onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.currentTarget.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  )
}

const yearOptions = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => {
    const year = String(from + index)
    return { value: year, label: year }
  })

export function DashboardFilters({ locations, bounds, initial }: DashboardFiltersProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [filters, setFilters] = useState(initial)
  const update = (patch: Partial<DashboardFilterValues>) => setFilters((current) => ({ ...current, ...patch }))

  const locationOptions = [{ value: ALL_LOCATIONS, label: "All locations" }, ...locations.map((item) => ({ value: item.id, label: item.label }))]
  const irrigationOptions = IRRIGATION_FILTERS.map((value) => ({ value, label: IRRIGATION_FILTER_LABELS[value] }))

  const navigate = (href: string) => startTransition(() => router.push(href))

  function handleReset() {
    setFilters({ locationId: null, from: bounds.from, to: bounds.to, irrigation: "ALL" })
    navigate(DASHBOARD_PATH)
  }

  return (
    <Card.Root>
      <Card.Body>
        <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "2fr 1fr 1fr 1.5fr auto" }} gap="4" alignItems="end">
          <SelectField
            label="Location"
            value={filters.locationId ?? ALL_LOCATIONS}
            options={locationOptions}
            onChange={(value) => update({ locationId: value || null })}
          />
          <SelectField
            label="Start Year"
            value={String(filters.from)}
            options={yearOptions(bounds.from, filters.to)}
            onChange={(value) => update({ from: Number(value) })}
          />
          <SelectField
            label="End Year"
            value={String(filters.to)}
            options={yearOptions(filters.from, bounds.to)}
            onChange={(value) => update({ to: Number(value) })}
          />
          <SelectField
            label="Irrigation Status"
            value={filters.irrigation}
            options={irrigationOptions}
            onChange={(value) => {
              if (isIrrigationFilter(value)) update({ irrigation: value })
            }}
          />
          <HStack gap="2">
            <Button onClick={() => navigate(dashboardHref(filters))} loading={pending}>
              <LuFilter /> Apply Filters
            </Button>
            <Button variant="ghost" onClick={handleReset} disabled={pending}>
              <LuRotateCcw /> Reset
            </Button>
          </HStack>
        </Grid>
      </Card.Body>
    </Card.Root>
  )
}
