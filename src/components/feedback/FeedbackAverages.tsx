import { Card, HStack, Progress, RatingGroup, Stack, Text } from "@chakra-ui/react"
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
                <Progress.Root key={key} value={average} max={RATING_MAX} colorPalette="brand">
                  <HStack justify="space-between" mb="1">
                    <Progress.Label>{label}</Progress.Label>
                    <HStack gap="2">
                      <RatingGroup.Root
                        count={RATING_MAX}
                        value={Math.round(average * 2) / 2}
                        allowHalf
                        readOnly
                        size="xs"
                        colorPalette="accent"
                        aria-label={`${label}: ${average.toFixed(1)} out of ${RATING_MAX}`}
                      >
                        <RatingGroup.Control />
                      </RatingGroup.Root>
                      <Text textStyle="sm" fontFamily="mono" fontWeight="semibold">
                        {average.toFixed(1)} / {RATING_MAX}
                      </Text>
                    </HStack>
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
