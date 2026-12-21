"use client"

import { Button, Card, Stack, Text } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuPlay } from "react-icons/lu"
import { runPrediction } from "@/actions/prediction"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { ArimaParameterBox } from "@/components/prediction/ArimaParameterBox"
import { IrrigationSelect } from "@/components/prediction/IrrigationSelect"
import { toaster } from "@/components/ui/toaster"
import { usePredictionParams } from "@/hooks/use-prediction-params"
import type { ModelOrder } from "@/types/model"
import type { Irrigation } from "@/types/production"

interface PredictionControlsProps {
  locations: LocationOption[]
  selectedLocationId: string
  irrigation: Irrigation
  model: ModelOrder | null
  seriesError: string | null
  canRun: boolean
  canViewModels: boolean
}

export function PredictionControls({
  locations,
  selectedLocationId,
  irrigation,
  model,
  seriesError,
  canRun,
  canViewModels,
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
              disabled={!model || !!seriesError}
            >
              <LuPlay /> Run Estimation
            </Button>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
