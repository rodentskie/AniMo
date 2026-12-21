"use client"

import { Button, Card, Field, HStack, Input, Stack } from "@chakra-ui/react"
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react"
import { z } from "zod"
import { saveProductionRecord } from "@/actions/production"
import { IrrigationRadioGroup } from "@/components/data/IrrigationRadioGroup"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { toaster } from "@/components/ui/toaster"
import { useLocationParam } from "@/hooks/use-location-param"
import { useProductionFormStore } from "@/stores/production-form"
import { productionRecordSchema, type ProductionFieldName } from "@/types/production"

type FieldErrors = Partial<Record<ProductionFieldName, string>>

interface HistoricalDataFormProps {
  locations: LocationOption[]
  selectedLocationId: string
  headerAction?: ReactNode
}

export function HistoricalDataForm({ locations, selectedLocationId, headerAction }: HistoricalDataFormProps) {
  const selectLocation = useLocationParam()
  const { values, editingId, resetCount, setField, reset } = useProductionFormStore()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()
  const cardRef = useRef<HTMLDivElement>(null)
  const yearRef = useRef<HTMLInputElement>(null)

  // Edit is clicked in the records table below, so bring the form into view.
  useEffect(() => {
    if (!editingId) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    cardRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
    yearRef.current?.focus({ preventScroll: true })
  }, [editingId])

  function handleLocationChange(locationId: string) {
    reset()
    setFieldErrors({})
    selectLocation(locationId)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = productionRecordSchema.safeParse({ locationId: selectedLocationId, ...values })
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({
        locationId: errors.locationId?.[0],
        year: errors.year?.[0],
        irrigation: errors.irrigation?.[0],
        production: errors.production?.[0],
      })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await saveProductionRecord(parsed.data)
      if (!result.success || !result.data) {
        toaster.create({ type: "error", title: "Couldn't save data", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: result.data.status === "updated" ? "Updated" : "Saved" })
      reset()
    })
  }

  return (
    <Card.Root ref={cardRef} scrollMarginTop="24">
      <Card.Header>
        <HStack justify="space-between" gap="2" wrap="wrap">
          <Card.Title>Historical Data Input</Card.Title>
          {headerAction}
        </HStack>
      </Card.Header>
      <Card.Body>
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap="4">
            <LocationSelect
              options={locations}
              value={selectedLocationId}
              error={fieldErrors.locationId}
              disabled={isPending}
              onChange={handleLocationChange}
            />
            <Field.Root invalid={!!fieldErrors.year} required>
              <Field.Label>
                Year
                <Field.RequiredIndicator />
              </Field.Label>
              <Input
                ref={yearRef}
                name="year"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 2020"
                value={values.year}
                onChange={(event) => setField("year", event.target.value)}
                disabled={isPending}
              />
              <Field.ErrorText>{fieldErrors.year}</Field.ErrorText>
            </Field.Root>
            <IrrigationRadioGroup
              key={resetCount}
              value={values.irrigation}
              error={fieldErrors.irrigation}
              disabled={isPending}
              onChange={(irrigation) => setField("irrigation", irrigation)}
            />
            <Field.Root invalid={!!fieldErrors.production} required>
              <Field.Label>
                Rice Production (MT)
                <Field.RequiredIndicator />
              </Field.Label>
              <Input
                name="production"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="e.g. 150000"
                value={values.production}
                onChange={(event) => setField("production", event.target.value)}
                disabled={isPending}
              />
              <Field.ErrorText>{fieldErrors.production}</Field.ErrorText>
            </Field.Root>
            <HStack gap="2">
              <Button type="submit" colorPalette="brand" flex="1" loading={isPending} loadingText="Saving">
                Save Data
              </Button>
              {editingId && (
                <Button variant="outline" onClick={reset} disabled={isPending}>
                  Cancel edit
                </Button>
              )}
            </HStack>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
