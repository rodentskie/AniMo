import { z } from "zod";

export const FEEDBACK_COMMENT_MAX = 500;
export const RATING_MAX = 5;

export const FEEDBACK_CRITERIA = [
  { key: "usability", label: "Usability" },
  { key: "clarity", label: "Clarity" },
  { key: "functionality", label: "Functionality" },
  { key: "practicalUsefulness", label: "Practical Usefulness" },
] as const;

export type FeedbackCriterion = (typeof FEEDBACK_CRITERIA)[number]["key"];

const ratingSchema = z
  .number({ error: "Choose a rating from 1 to 5" })
  .int("Choose a rating from 1 to 5")
  .min(1, "Choose a rating from 1 to 5")
  .max(RATING_MAX, "Choose a rating from 1 to 5");

export const feedbackSchema = z.object({
  usability: ratingSchema,
  clarity: ratingSchema,
  functionality: ratingSchema,
  practicalUsefulness: ratingSchema,
  comment: z
    .string()
    .trim()
    .max(FEEDBACK_COMMENT_MAX, `Comment must be at most ${FEEDBACK_COMMENT_MAX} characters`)
    .optional()
    .transform((value) => value || undefined),
});

export type FeedbackInput = z.input<typeof feedbackSchema>;
export type FeedbackFieldName = keyof FeedbackInput;

export type FeedbackRatings = Record<FeedbackCriterion, number>;

export interface FeedbackAveragesData {
  averages: Record<FeedbackCriterion, number | null>;
  count: number;
}

export interface SubmitFeedbackResult {
  feedbackId: string;
}
