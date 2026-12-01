"use client"

import { Button, Card, Field, RatingGroup, Stack, Textarea } from "@chakra-ui/react"
import { useState, useTransition, type FormEvent } from "react"
import { z } from "zod"
import { submitFeedback } from "@/actions/feedback"
import { toaster } from "@/components/ui/toaster"
import {
  FEEDBACK_COMMENT_MAX,
  FEEDBACK_CRITERIA,
  RATING_MAX,
  feedbackSchema,
  type FeedbackCriterion,
  type FeedbackFieldName,
  type FeedbackRatings,
} from "@/types/feedback"

type FieldErrors = Partial<Record<FeedbackFieldName, string>>

const EMPTY_RATINGS: FeedbackRatings = { usability: 0, clarity: 0, functionality: 0, practicalUsefulness: 0 }

interface FeedbackFormProps {
  lastSubmittedOn: string | null
}

export function FeedbackForm({ lastSubmittedOn }: FeedbackFormProps) {
  const [ratings, setRatings] = useState<FeedbackRatings>(EMPTY_RATINGS)
  const [comment, setComment] = useState("")
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()

  function handleRatingChange(key: FeedbackCriterion, value: number) {
    setRatings((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => ({ ...current, [key]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = feedbackSchema.safeParse({ ...ratings, comment })
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors(Object.fromEntries(Object.entries(errors).map(([key, messages]) => [key, messages?.[0]])))
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await submitFeedback(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't submit feedback", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Thanks for your feedback!" })
      setRatings(EMPTY_RATINGS)
      setComment("")
    })
  }

  return (
    <Card.Root alignSelf="start">
      <Card.Header>
        <Card.Title>Rate AniMo</Card.Title>
        <Card.Description>
          {lastSubmittedOn ? `You last submitted feedback on ${lastSubmittedOn}.` : "Tell us how AniMo works for you."}
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap="4">
            {FEEDBACK_CRITERIA.map(({ key, label }) => (
              <Field.Root key={key} invalid={!!fieldErrors[key]} required>
                <RatingGroup.Root
                  count={RATING_MAX}
                  value={ratings[key]}
                  onValueChange={(details) => handleRatingChange(key, details.value)}
                  disabled={isPending}
                  colorPalette="yellow"
                  flexDirection="column"
                  alignItems="start"
                  gap="1.5"
                >
                  <RatingGroup.Label>
                    {label}
                    <Field.RequiredIndicator />
                  </RatingGroup.Label>
                  <RatingGroup.HiddenInput />
                  <RatingGroup.Control />
                </RatingGroup.Root>
                <Field.ErrorText>{fieldErrors[key]}</Field.ErrorText>
              </Field.Root>
            ))}
            <Field.Root invalid={!!fieldErrors.comment}>
              <Field.Label>Comment (optional)</Field.Label>
              <Textarea
                name="comment"
                value={comment}
                maxLength={FEEDBACK_COMMENT_MAX}
                placeholder="What did you like, or what could be better?"
                onChange={(event) => setComment(event.target.value)}
                disabled={isPending}
              />
              <Field.HelperText>
                {comment.length} / {FEEDBACK_COMMENT_MAX}
              </Field.HelperText>
              <Field.ErrorText>{fieldErrors.comment}</Field.ErrorText>
            </Field.Root>
            <Button type="submit" colorPalette="green" loading={isPending} loadingText="Submitting">
              Submit Feedback
            </Button>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
