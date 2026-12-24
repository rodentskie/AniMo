import { Grid, Heading, Stack } from "@chakra-ui/react"
import { FeedbackAverages } from "@/components/feedback/FeedbackAverages"
import { FeedbackForm } from "@/components/feedback/FeedbackForm"
import { prisma } from "@/lib/prisma"
import type { FeedbackAveragesData } from "@/types/feedback"

interface UserFeedbackSectionProps {
  userId: string
  canRead: boolean
  canSubmit: boolean
}

async function getFeedbackAverages(): Promise<FeedbackAveragesData> {
  const result = await prisma.feedback.aggregate({
    _avg: { usability: true, clarity: true, functionality: true, practicalUsefulness: true },
    _count: true,
  })
  return { averages: result._avg, count: result._count }
}

async function getLastSubmittedOn(userId: string): Promise<string | null> {
  const last = await prisma.feedback.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  })
  return last ? last.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" }) : null
}

export async function UserFeedbackSection({ userId, canRead, canSubmit }: UserFeedbackSectionProps) {
  if (!canRead && !canSubmit) return null

  const [averages, lastSubmittedOn] = await Promise.all([
    canRead ? getFeedbackAverages() : null,
    canSubmit ? getLastSubmittedOn(userId) : null,
  ])

  return (
    <Stack gap="4">
      <Heading as="h2" size="lg" color="fg.heading">
        User Feedback
      </Heading>
      <Grid templateColumns={{ base: "1fr", lg: averages && canSubmit ? "repeat(2, minmax(0, 1fr))" : "1fr" }} gap="6">
        {averages && <FeedbackAverages data={averages} />}
        {canSubmit && <FeedbackForm lastSubmittedOn={lastSubmittedOn} />}
      </Grid>
    </Stack>
  )
}
