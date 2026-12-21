import { HStack, Link, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { InfoTip } from "@/components/prediction/InfoTip"
import { formatModelOrder, type ModelOrder } from "@/types/model"

interface ArimaParameterBoxProps {
  model: ModelOrder | null
  canViewModels: boolean
}

interface ParameterChip {
  key: keyof ModelOrder
  name: string
  help: string
}

const PARAMETERS: ParameterChip[] = [
  {
    key: "p",
    name: "AR",
    help: "Autoregressive order: how many past years of production the model uses to estimate the next year.",
  },
  {
    key: "d",
    name: "Differencing",
    help: "How many times the series is differenced (year-to-year changes) to remove the trend before fitting.",
  },
  {
    key: "q",
    name: "MA",
    help: "Moving-average order: how many past estimation errors the model uses to correct the next estimate.",
  },
]

function SettingsNote({ canViewModels }: { canViewModels: boolean }) {
  return (
    <Text textStyle="xs" color="fg.muted">
      Model parameters are managed in{" "}
      {canViewModels ? (
        <Link asChild colorPalette="brand" fontWeight="medium">
          <NextLink href="/settings/models">Settings → Models</NextLink>
        </Link>
      ) : (
        "Settings → Models"
      )}
      .
    </Text>
  )
}

export function ArimaParameterBox({ model, canViewModels }: ArimaParameterBoxProps) {
  return (
    <Stack gap="3" p="4" rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
      <Stack gap="1">
        <Text textStyle="sm" fontWeight="semibold">
          ARIMA Parameter Configuration
        </Text>
        {model ? (
          <Text fontFamily="mono" fontWeight="semibold" color="fg.heading">
            {formatModelOrder(model)}
          </Text>
        ) : (
          <Text textStyle="sm" color="fg.warning">
            No active model. Ask an admin to set one in Settings.
          </Text>
        )}
      </Stack>
      {model && (
        <Stack gap="2">
          {PARAMETERS.map((parameter) => (
            <HStack
              key={parameter.key}
              gap="3"
              px="3"
              py="1.5"
              rounded="md"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Text fontFamily="mono" fontWeight="semibold" color="brand.fg" whiteSpace="nowrap">
                {parameter.key} = {model[parameter.key]}
              </Text>
              <Text textStyle="sm" color="fg.muted" flex="1">
                {parameter.name}
              </Text>
              <InfoTip label={`${parameter.key} (${parameter.name})`} content={parameter.help} />
            </HStack>
          ))}
        </Stack>
      )}
      <SettingsNote canViewModels={canViewModels} />
    </Stack>
  )
}
