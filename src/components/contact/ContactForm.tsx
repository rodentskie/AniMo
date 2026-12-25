"use client"

import { Button, Card, Field, Input, SimpleGrid, Stack, Textarea } from "@chakra-ui/react"
import { useState, useTransition, type FormEvent } from "react"
import { z } from "zod"
import { submitContactMessage } from "@/actions/contact"
import { toaster } from "@/components/ui/toaster"
import {
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGE_MAX,
  CONTACT_NAME_MAX,
  CONTACT_SUBJECT_MAX,
  contactMessageSchema,
  type ContactFieldName,
} from "@/types/contact"

interface ContactFormProps {
  defaultName: string
  defaultEmail: string
}

export function ContactForm({ defaultName, defaultEmail }: ContactFormProps) {
  const [values, setValues] = useState({ name: defaultName, email: defaultEmail, subject: "", message: "" })
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactFieldName, string>>>({})
  const [isPending, startTransition] = useTransition()

  function setValue(field: ContactFieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = contactMessageSchema.safeParse(values)
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({
        name: errors.name?.[0],
        email: errors.email?.[0],
        subject: errors.subject?.[0],
        message: errors.message?.[0],
      })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await submitContactMessage(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't send message", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Message sent", description: "An administrator will read it soon." })
      setValues((current) => ({ ...current, subject: "", message: "" }))
    })
  }

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Card.Title>Send a Message</Card.Title>
      </Card.Header>
      <Card.Body>
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap="4">
            <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
              <Field.Root invalid={!!fieldErrors.name} required disabled={isPending}>
                <Field.Label>
                  Name
                  <Field.RequiredIndicator />
                </Field.Label>
                <Input
                  autoComplete="name"
                  maxLength={CONTACT_NAME_MAX}
                  value={values.name}
                  onChange={(event) => setValue("name", event.target.value)}
                />
                <Field.ErrorText>{fieldErrors.name}</Field.ErrorText>
              </Field.Root>
              <Field.Root invalid={!!fieldErrors.email} required disabled={isPending}>
                <Field.Label>
                  Email Address
                  <Field.RequiredIndicator />
                </Field.Label>
                <Input
                  type="email"
                  autoComplete="email"
                  maxLength={CONTACT_EMAIL_MAX}
                  value={values.email}
                  onChange={(event) => setValue("email", event.target.value)}
                />
                <Field.ErrorText>{fieldErrors.email}</Field.ErrorText>
              </Field.Root>
            </SimpleGrid>
            <Field.Root invalid={!!fieldErrors.subject} required disabled={isPending}>
              <Field.Label>
                Subject
                <Field.RequiredIndicator />
              </Field.Label>
              <Input
                placeholder="Dataset inquiry, ARIMA question, or feedback"
                maxLength={CONTACT_SUBJECT_MAX}
                value={values.subject}
                onChange={(event) => setValue("subject", event.target.value)}
              />
              <Field.ErrorText>{fieldErrors.subject}</Field.ErrorText>
            </Field.Root>
            <Field.Root invalid={!!fieldErrors.message} required disabled={isPending}>
              <Field.Label>
                Message
                <Field.RequiredIndicator />
              </Field.Label>
              <Textarea
                rows={7}
                placeholder="Write your question or feedback here…"
                maxLength={CONTACT_MESSAGE_MAX}
                value={values.message}
                onChange={(event) => setValue("message", event.target.value)}
              />
              <Field.ErrorText>{fieldErrors.message}</Field.ErrorText>
            </Field.Root>
            <Button
              type="submit"
              colorPalette="brand"
              alignSelf="start"
              loading={isPending}
              loadingText="Sending"
            >
              Send Message
            </Button>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
