"use client"

import { Button, Field, HStack, Input, SimpleGrid, Stack } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type FormEvent } from "react"
import { z } from "zod"
import { updateProfile } from "@/actions/account"
import { toaster } from "@/components/ui/toaster"
import { NAME_MAX_LENGTH, profileSchema } from "@/types/account"

type FieldErrors = Partial<Record<"firstName" | "lastName", string>>

interface ProfileFormProps {
  firstName: string
  lastName: string
  email: string
}

export function ProfileForm({ firstName, lastName, email }: ProfileFormProps) {
  const router = useRouter()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = profileSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({ firstName: errors.firstName?.[0], lastName: errors.lastName?.[0] })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await updateProfile(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't update name", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: "Name updated" })
      router.refresh()
    })
  }

  return (
    <Stack asChild gap="4">
      <form onSubmit={handleSubmit} noValidate>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <Field.Root invalid={!!fieldErrors.firstName} required>
            <Field.Label>
              First name
              <Field.RequiredIndicator />
            </Field.Label>
            <Input name="firstName" autoComplete="given-name" maxLength={NAME_MAX_LENGTH} defaultValue={firstName} />
            <Field.ErrorText>{fieldErrors.firstName}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={!!fieldErrors.lastName} required>
            <Field.Label>
              Last name
              <Field.RequiredIndicator />
            </Field.Label>
            <Input name="lastName" autoComplete="family-name" maxLength={NAME_MAX_LENGTH} defaultValue={lastName} />
            <Field.ErrorText>{fieldErrors.lastName}</Field.ErrorText>
          </Field.Root>
        </SimpleGrid>
        <Field.Root readOnly>
          <Field.Label>Email</Field.Label>
          <Input value={email} readOnly variant="subtle" />
          <Field.HelperText>Contact an administrator to change your email.</Field.HelperText>
        </Field.Root>
        <HStack justify="flex-end">
          <Button type="submit" colorPalette="green" loading={isPending} loadingText="Saving">
            Save name
          </Button>
        </HStack>
      </form>
    </Stack>
  )
}
