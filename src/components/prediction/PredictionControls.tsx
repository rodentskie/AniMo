"use client"

import { Button, Card, Stack, Text } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuPlay } from "react-icons/lu"
import { runPrediction } from "@/actions/prediction"
import { IrrigationRadioGroup } from "@/components/data/IrrigationRadioGroup"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { toaster } from "@/components/ui/toaster"
import { usePredictionParams } from "@/hooks/use-prediction-params"
import type { Irrigation } from "@/types/production"

interface PredictionControlsProps {
  locations: LocationOption[]
  selectedLocationId: string
  irrigation: Irrigation
  modelLabel: string | null
  seriesError: string | null
  canRun: boolean
}

export function PredictionControls({
  locations,
  selectedLocationId,
  irrigation,
  modelLabel,
  seriesError,
  canRun,
}: PredictionControlsProps) {
  const setParams = usePredictionParams()
  const [isPending, startTransition] = useTransition()

  function handleRun() {
    startTransition(async () => {
      const result = await runPrediction({ locationId: selectedLocationId, irrigation })
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't run ARIMA", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Forecast ready" })
    })
  }

  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>Run Prediction</Card.Title>
        <Card.Description>View your prediction results using the ARIMA model.</Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <LocationSelect
            options={locations}
            value={selectedLocationId}
            disabled={isPending}
            onChange={(location) => setParams({ location, irrigation })}
          />
          <IrrigationRadioGroup
            value={irrigation}
            disabled={isPending}
            onChange={(value) => setParams({ location: selectedLocationId, irrigation: value })}
          />
          {modelLabel ? (
            <Text textStyle="sm" color="fg.muted">
              Model: {modelLabel}
            </Text>
          ) : (
            <Text textStyle="sm" color="fg.warning">
              No active model. Ask an admin to set one in Settings.
            </Text>
          )}
          {seriesError && (
            <Text textStyle="sm" color="fg.error">
              {seriesError}
            </Text>
          )}
          {canRun && (
            <Button
              colorPalette="green"
              onClick={handleRun}
              loading={isPending}
              loadingText="Running…"
              disabled={!modelLabel || !!seriesError}
            >
              <LuPlay /> Run ARIMA
            </Button>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
