import { Card, HStack, Progress, Stack, Text } from "@chakra-ui/react"
import { FEEDBACK_CRITERIA, RATING_MAX, type FeedbackAveragesData } from "@/types/feedback"

interface FeedbackAveragesProps {
  data: FeedbackAveragesData
}

export function FeedbackAverages({ data }: FeedbackAveragesProps) {
  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>Average Ratings</Card.Title>
        {data.count > 0 && (
          <Card.Description>
            Based on {data.count} {data.count === 1 ? "response" : "responses"}
          </Card.Description>
        )}
      </Card.Header>
      <Card.Body>
        {data.count === 0 ? (
          <Text color="fg.muted">No feedback yet.</Text>
        ) : (
          <Stack gap="4">
            {FEEDBACK_CRITERIA.map(({ key, label }) => {
              const average = data.averages[key] ?? 0
              return (
                <Progress.Root key={key} value={average} max={RATING_MAX} colorPalette="green">
                  <HStack justify="space-between" mb="1">
                    <Progress.Label>{label}</Progress.Label>
                    <Text textStyle="sm" fontWeight="medium">
                      {average.toFixed(1)} / {RATING_MAX}
                    </Text>
                  </HStack>
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>
              )
            })}
          </Stack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
