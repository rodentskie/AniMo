import { z } from "zod";

export const CONTACT_NAME_MAX = 100;
export const CONTACT_EMAIL_MAX = 254;
export const CONTACT_SUBJECT_MAX = 150;
export const CONTACT_MESSAGE_MAX = 5000;

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

export const contactMessageSchema = z.object({
  name: requiredText("Name", CONTACT_NAME_MAX),
  email: requiredText("Email address", CONTACT_EMAIL_MAX).pipe(z.email("Enter a valid email address")),
  subject: requiredText("Subject", CONTACT_SUBJECT_MAX),
  message: requiredText("Message", CONTACT_MESSAGE_MAX),
});

export const contactMessageIdSchema = z.string().min(1, "Message is required");

export type ContactMessageInput = z.input<typeof contactMessageSchema>;
export type ContactFieldName = keyof ContactMessageInput;

export interface ContactMessageResult {
  id: string;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  // Formatted on the server, so the client never depends on its own time zone.
  receivedAt: string;
}
