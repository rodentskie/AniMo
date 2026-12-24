"use client"

import { Button, Card, Flex, Stack, Text } from "@chakra-ui/react"
import { useState, useTransition } from "react"
import { LuActivity, LuPlay } from "react-icons/lu"
import { runPrediction } from "@/actions/prediction"
import { runAdfTest } from "@/actions/stationarity"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { AdfResultCard } from "@/components/prediction/AdfResultCard"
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
import type { AdfResult } from "@/types/stationarity"

// The page keys this component by location + irrigation, so the years, horizon and ADF result reset when either changes.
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
  const [isTesting, startTesting] = useTransition()
  // Not stored: cleared whenever the series or range it was computed for changes.
  const [adfResult, setAdfResult] = useState<AdfResult | null>(null)
  const [fromText, setFromText] = useState(String(dataRange?.first ?? ""))
  const [toText, setToText] = useState(String(dataRange?.last ?? ""))
  const [horizon, setHorizon] = useState(FORECAST_HORIZON)
  const fromYear = toYear(fromText)
  const lastYear = toYear(toText)
  const inputError = getInputError(dataRange, fromYear, lastYear)
  const seriesError =
    inputError ?? (dataRange ? getRangeError(seriesYears, dataRange, fromYear, lastYear) : null)
  const isBusy = isPending || isTesting

  function handleFromChange(value: string) {
    setFromText(value)
    setAdfResult(null)
  }

  function handleToChange(value: string) {
    setToText(value)
    setAdfResult(null)
  }

  function handleAdfTest(d: number) {
    startTesting(async () => {
      const result = await runAdfTest({ locationId: selectedLocationId, irrigation, fromYear, toYear: lastYear, d })
      if (!result.success || !result.data) {
        toaster.create({ type: "error", title: "Couldn't run the ADF test", description: result.error, closable: true })
        return
      }
      setAdfResult(result.data)
    })
  }

  // A fresh test starts again at d = 0, so the previous result is dropped while it runs.
  function handleAdfStart() {
    setAdfResult(null)
    handleAdfTest(0)
  }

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
    <Stack gap="6" position={{ lg: "sticky" }} top={{ lg: "24" }} minW="0">
      <Card.Root>
        <Card.Header>
          <Card.Title>1. Estimation Setup</Card.Title>
          <Card.Description>Choose a series, then run the active ARIMA model.</Card.Description>
        </Card.Header>
        <Card.Body>
          <Stack gap="4">
            <LocationSelect
              options={locations}
              value={selectedLocationId}
              disabled={isBusy}
              onChange={(location) => setParams({ location, irrigation })}
            />
            <IrrigationSelect
              value={irrigation}
              disabled={isBusy}
              onChange={(value) => setParams({ location: selectedLocationId, irrigation: value })}
            />
            {dataRange && (
              <YearRangeFields
                from={fromText}
                to={toText}
                min={dataRange.first}
                max={dataRange.last}
                disabled={isBusy}
                onFromChange={handleFromChange}
                onToChange={handleToChange}
              />
            )}
            <HorizonSlider value={horizon} disabled={isBusy} onChange={setHorizon} />
            <ArimaParameterBox model={model} canViewModels={canViewModels} />
            {seriesError && (
              <Text textStyle="sm" color="fg.error">
                {seriesError}
              </Text>
            )}
            {canRun && (
              <Flex gap="3" wrap="wrap">
                <Button
                  colorPalette="brand"
                  flex="1 0 auto"
                  onClick={handleRun}
                  loading={isPending}
                  loadingText="Running…"
                  disabled={!model || !!inputError || isTesting}
                >
                  <LuPlay /> Run Estimation
                </Button>
                <Button
                  variant="outline"
                  colorPalette="brand"
                  flex="1 0 auto"
                  onClick={handleAdfStart}
                  loading={isTesting && !adfResult}
                  loadingText="Testing…"
                  disabled={!!inputError || isBusy}
                >
                  <LuActivity /> Test Stationarity (ADF)
                </Button>
              </Flex>
            )}
          </Stack>
        </Card.Body>
      </Card.Root>
      {adfResult && <AdfResultCard result={adfResult} isPending={isTesting} onRetest={handleAdfTest} />}
    </Stack>
  )
}
