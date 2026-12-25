import { Card, List, Separator, Stack, Text } from "@chakra-ui/react"

const PROJECT_TITLE =
  "An ARIMA (Autoregressive Integrated Moving Average) Time-Series Model for Estimating Rice Production Trends in the Philippines"

const CORE_VARIABLES = [
  "Time (Year)",
  "Historical Rice Production (Metric Tons)",
  "Irrigation Status (Irrigated / Non-irrigated)",
]

const NO_LOCATIONS = "No active locations yet"

interface ProjectInfoCardProps {
  // Active location names as one phrase, or null when there are none.
  locations: string | null
}

export function ProjectInfoCard({ locations }: ProjectInfoCardProps) {
  return (
    <Card.Root variant="outline" alignSelf="start">
      <Card.Header>
        <Card.Title>Project Information</Card.Title>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <Stack gap="1">
            <Text fontWeight="bold">AniMo</Text>
            <Text color="fg.muted">{PROJECT_TITLE}</Text>
          </Stack>
          <Separator />
          <Stack gap="1">
            <Text fontWeight="bold">Locations:</Text>
            <Text color="fg.muted">{locations ?? NO_LOCATIONS}</Text>
          </Stack>
          <Stack gap="1">
            <Text fontWeight="bold">Core Variables:</Text>
            <List.Root ps="5" color="fg.muted">
              {CORE_VARIABLES.map((variable) => (
                <List.Item key={variable}>{variable}</List.Item>
              ))}
            </List.Root>
          </Stack>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
