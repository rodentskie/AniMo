"use client"

import { Button, Card, Stack, Text } from "@chakra-ui/react"
import { useState, useTransition } from "react"
import { LuPlay } from "react-icons/lu"
import { runEvaluation } from "@/actions/evaluation"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { TestSizeSelect } from "@/components/evaluation/TestSizeSelect"
import { IrrigationSelect } from "@/components/prediction/IrrigationSelect"
import { toaster } from "@/components/ui/toaster"
import { usePredictionParams } from "@/hooks/use-prediction-params"
import type { TestSize } from "@/types/evaluation"
import type { SeriesIrrigation } from "@/types/production"

interface EvaluationControlsProps {
  locations: LocationOption[]
  selectedLocationId: string
  irrigation: SeriesIrrigation
  initialTestSize: TestSize
  modelLabel: string | null
  seriesErrors: Record<TestSize, string | null>
  canRun: boolean
}

export function EvaluationControls({
  locations,
  selectedLocationId,
  irrigation,
  initialTestSize,
  modelLabel,
  seriesErrors,
  canRun,
}: EvaluationControlsProps) {
  const setParams = usePredictionParams()
  const [testSize, setTestSize] = useState<TestSize>(initialTestSize)
  const [isPending, startTransition] = useTransition()
  const seriesError = seriesErrors[testSize]

  function handleRun() {
    startTransition(async () => {
      const result = await runEvaluation({ locationId: selectedLocationId, irrigation, testSize })
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't run evaluation", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Evaluation complete" })
    })
  }

  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>Evaluation Setup</Card.Title>
        <Card.Description>Hold out the last years and compare the model&apos;s estimates with the actual values.</Card.Description>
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
          {canRun && <TestSizeSelect value={testSize} disabled={isPending} onChange={setTestSize} />}
          {modelLabel ? (
            <Stack gap="0.5" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="lg" px="3" py="2">
              <Text textStyle="xs" color="fg.muted">
                Active model
              </Text>
              <Text fontFamily="mono" fontWeight="semibold" color="fg.heading">
                {modelLabel}
              </Text>
            </Stack>
          ) : (
            <Text textStyle="sm" color="fg.warning">
              No active model. Ask an admin to set one in Settings.
            </Text>
          )}
          {canRun && seriesError && (
            <Text textStyle="sm" color="fg.error">
              {seriesError}
            </Text>
          )}
          {canRun && (
            <Button
              colorPalette="brand"
              onClick={handleRun}
              loading={isPending}
              loadingText="Evaluating…"
              disabled={!modelLabel || !!seriesError}
            >
              <LuPlay /> Run Evaluation
            </Button>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
