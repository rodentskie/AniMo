"use client"

import { Button, Card, Stack, Text } from "@chakra-ui/react"
import { useState, useTransition } from "react"
import { LuPlay } from "react-icons/lu"
import { runPrediction } from "@/actions/prediction"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { ArimaParameterBox } from "@/components/prediction/ArimaParameterBox"
import { HorizonSlider } from "@/components/prediction/HorizonSlider"
import { IrrigationSelect } from "@/components/prediction/IrrigationSelect"
import { YearRangeFields } from "@/components/prediction/YearRangeFields"
import { toaster } from "@/components/ui/toaster"
import { usePredictionParams } from "@/hooks/use-prediction-params"
import { checkSeriesSelection, selectYears, type DataRange, type SeriesYears } from "@/lib/arima/validate"
import type { ModelOrder } from "@/types/model"
import { FORECAST_HORIZON, YEAR_ORDER_ERROR } from "@/types/prediction"
import type { SeriesIrrigation } from "@/types/production"

// The page keys this component by location + irrigation, so the years and horizon reset when either changes.
interface PredictionControlsProps {
  locations: LocationOption[]
  selectedLocationId: string
  irrigation: SeriesIrrigation
  model: ModelOrder | null
  seriesYears: SeriesYears
  dataRange: DataRange | null
  canRun: boolean
  canViewModels: boolean
}

const toYear = (value: string) => (value.trim() === "" ? NaN : Number(value))

// Without data or whole years there is nothing to send, so Run stays disabled.
function getInputError(dataRange: DataRange | null, from: number, to: number): string | null {
  if (!dataRange) return "No production data for this series"
  if (!Number.isInteger(from) || !Number.isInteger(to)) return "Enter whole start and end years"
  return null
}

// The checks the action runs, shown early. Run stays enabled; the action rejects with a toast.
function getRangeError(seriesYears: SeriesYears, dataRange: DataRange, from: number, to: number): string | null {
  if (from >= to) return YEAR_ORDER_ERROR
  const selection = { from, to }
  return checkSeriesSelection(selection, dataRange, selectYears(seriesYears, selection))
}

export function PredictionControls({
  locations,
  selectedLocationId,
  irrigation,
  model,
  seriesYears,
  dataRange,
  canRun,
  canViewModels,
}: PredictionControlsProps) {
  const setParams = usePredictionParams()
  const [isPending, startTransition] = useTransition()
  const [fromText, setFromText] = useState(String(dataRange?.first ?? ""))
  const [toText, setToText] = useState(String(dataRange?.last ?? ""))
  const [horizon, setHorizon] = useState(FORECAST_HORIZON)
  const fromYear = toYear(fromText)
  const lastYear = toYear(toText)
  const inputError = getInputError(dataRange, fromYear, lastYear)
  const seriesError =
    inputError ?? (dataRange ? getRangeError(seriesYears, dataRange, fromYear, lastYear) : null)

  function handleRun() {
    startTransition(async () => {
      const result = await runPrediction({
        locationId: selectedLocationId,
        irrigation,
        horizon,
        fromYear,
        toYear: lastYear,
      })
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't run ARIMA", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Forecast ready" })
    })
  }

  return (
    <Card.Root position={{ lg: "sticky" }} top={{ lg: "24" }}>
      <Card.Header>
        <Card.Title>1. Estimation Setup</Card.Title>
        <Card.Description>Choose a series, then run the active ARIMA model.</Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <LocationSelect
            options={locations}
            value={selectedLocationId}
            disabled={isPending}
            onChange={(location) => setParams({ location, irrigation })}
          />
          <IrrigationSelect
            value={irrigation}
            disabled={isPending}
            onChange={(value) => setParams({ location: selectedLocationId, irrigation: value })}
          />
          {dataRange && (
            <YearRangeFields
              from={fromText}
              to={toText}
              min={dataRange.first}
              max={dataRange.last}
              disabled={isPending}
              onFromChange={setFromText}
              onToChange={setToText}
            />
          )}
          <HorizonSlider value={horizon} disabled={isPending} onChange={setHorizon} />
          <ArimaParameterBox model={model} canViewModels={canViewModels} />
          {seriesError && (
            <Text textStyle="sm" color="fg.error">
              {seriesError}
            </Text>
          )}
          {canRun && (
            <Button
              colorPalette="brand"
              width="full"
              onClick={handleRun}
              loading={isPending}
              loadingText="Running…"
              disabled={!model || !!inputError}
            >
              <LuPlay /> Run Estimation
            </Button>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
