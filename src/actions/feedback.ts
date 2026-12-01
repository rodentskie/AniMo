"use server";

import { revalidatePath } from "next/cache";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { feedbackSchema, type FeedbackInput, type SubmitFeedbackResult } from "@/types/feedback";
import type { ActionResult } from "@/types/location";

const EVALUATION_PATH = "/evaluation";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function submitFeedback(input: FeedbackInput): Promise<ActionResult<SubmitFeedbackResult>> {
  const user = await authorize("feedback:Submit");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    // feedback isn't audited, so no withAuditUser transaction. userId always comes from the session.
    const feedback = await prisma.feedback.create({
      data: { ...parsed.data, comment: parsed.data.comment ?? null, userId: user.id },
      select: { id: true },
    });

    revalidatePath(EVALUATION_PATH);
    return { success: true, data: { feedbackId: feedback.id } };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}
