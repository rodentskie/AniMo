"use client"

import { Field, HStack, Link, NumberInput, SegmentGroup, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { InfoTip } from "@/components/prediction/InfoTip"
import { formatModelOrder, MAX_D, MAX_P, MAX_Q, type ModelOrder } from "@/types/model"
import type { PredictionParamsInput } from "@/types/prediction"

export type ParamMode = PredictionParamsInput["mode"]
export type ManualOrderText = Record<keyof ModelOrder, string>
export type ManualOrderErrors = Partial<Record<keyof ModelOrder, string>>

interface ArimaParameterBoxProps {
  mode: ParamMode
  manual: ManualOrderText
  manualErrors: ManualOrderErrors
  activeModel: ModelOrder | null
  canViewModels: boolean
  disabled?: boolean
  onModeChange: (mode: ParamMode) => void
  onManualChange: (manual: ManualOrderText) => void
}

interface OrderParameter {
  key: keyof ModelOrder
  label: string
  max: number
  help: string
}

const PARAMETERS: OrderParameter[] = [
  {
    key: "p",
    label: "p (AR)",
    max: MAX_P,
    help: "Autoregressive order: how many past years of production the model uses to estimate the next year.",
  },
  {
    key: "d",
    label: "d (Differencing)",
    max: MAX_D,
    help: "How many times the series is differenced (year-to-year changes) to remove the trend before fitting.",
  },
  {
    key: "q",
    label: "q (MA)",
    max: MAX_Q,
    help: "Moving-average order: how many past estimation errors the model uses to correct the next estimate.",
  },
]

const MODE_LABELS: Record<ParamMode, string> = {
  AUTO_AICC: "Automatic (AICc)",
  MANUAL: "Manual",
  ACTIVE_MODEL: "Active model",
}

const isParamMode = (value: string | null): value is ParamMode => value !== null && value in MODE_LABELS

function AutomaticExplainer() {
  return (
    <Text textStyle="sm" color="fg.muted">
      Automatic mode runs the ADF stationarity test to determine{" "}
      <Text as="strong" color="fg">
        d
      </Text>
      , then evaluates candidate{" "}
      <Text as="strong" color="fg">
        (p, d, q)
      </Text>{" "}
      models and selects the one with the lowest corrected Akaike Information Criterion (AICc).
    </Text>
  )
}

interface ManualFieldsProps {
  manual: ManualOrderText
  errors: ManualOrderErrors
  disabled?: boolean
  onChange: (manual: ManualOrderText) => void
}

function ManualFields({ manual, errors, disabled, onChange }: ManualFieldsProps) {
  return (
    <Stack gap="2">
      {PARAMETERS.map((parameter) => (
        <Field.Root key={parameter.key} required invalid={!!errors[parameter.key]}>
          <HStack gap="2" width="full">
            <Field.Label flex="1" mb="0">
              {parameter.label}
            </Field.Label>
            <InfoTip label={parameter.label} content={parameter.help} />
            <NumberInput.Root
              value={manual[parameter.key]}
              min={0}
              max={parameter.max}
              step={1}
              formatOptions={{ useGrouping: false, maximumFractionDigits: 0 }}
              onValueChange={(details) => onChange({ ...manual, [parameter.key]: details.value })}
              disabled={disabled}
              width="24"
              size="sm"
            >
              <NumberInput.Control />
              <NumberInput.Input fontFamily="mono" />
            </NumberInput.Root>
          </HStack>
          <Field.ErrorText>{errors[parameter.key]}</Field.ErrorText>
        </Field.Root>
      ))}
    </Stack>
  )
}

function ActiveModel({ model, canViewModels }: { model: ModelOrder; canViewModels: boolean }) {
  return (
    <Stack gap="1">
      <Text fontFamily="mono" fontWeight="semibold" color="fg.heading">
        {formatModelOrder(model)}
      </Text>
      <Text textStyle="xs" color="fg.muted">
        from{" "}
        {canViewModels ? (
          <Link asChild colorPalette="brand" fontWeight="medium">
            <NextLink href="/settings/models">Settings → Models</NextLink>
          </Link>
        ) : (
          "Settings → Models"
        )}
      </Text>
    </Stack>
  )
}

export function ArimaParameterBox({
  mode,
  manual,
  manualErrors,
  activeModel,
  canViewModels,
  disabled,
  onModeChange,
  onManualChange,
}: ArimaParameterBoxProps) {
  const modes: ParamMode[] = activeModel ? ["AUTO_AICC", "MANUAL", "ACTIVE_MODEL"] : ["AUTO_AICC", "MANUAL"]
  return (
    <Stack gap="3" p="4" rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
      <Text textStyle="sm" fontWeight="semibold">
        ARIMA Parameter Configuration
      </Text>
      <SegmentGroup.Root
        size="sm"
        value={mode}
        disabled={disabled}
        onValueChange={(details) => isParamMode(details.value) && onModeChange(details.value)}
        display="flex"
        width="full"
        minW="0"
        height="auto"
      >
        <SegmentGroup.Indicator />
        {modes.map((value) => (
          <SegmentGroup.Item key={value} value={value} flex="1" minW="0" height="auto" px="2" py="1.5" whiteSpace="normal" justifyContent="center">
            <SegmentGroup.ItemText textAlign="center" textStyle="xs">
              {MODE_LABELS[value]}
            </SegmentGroup.ItemText>
            <SegmentGroup.ItemHiddenInput />
          </SegmentGroup.Item>
        ))}
      </SegmentGroup.Root>
      {mode === "AUTO_AICC" && <AutomaticExplainer />}
      {mode === "MANUAL" && (
        <ManualFields manual={manual} errors={manualErrors} disabled={disabled} onChange={onManualChange} />
      )}
      {mode === "ACTIVE_MODEL" && activeModel && <ActiveModel model={activeModel} canViewModels={canViewModels} />}
    </Stack>
  )
}
