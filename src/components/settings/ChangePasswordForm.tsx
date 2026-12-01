"use client"

import { Button, Field, HStack, Input, Stack } from "@chakra-ui/react"
import { signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type FormEvent } from "react"
import { z } from "zod"
import { changePassword } from "@/actions/account"
import { toaster } from "@/components/ui/toaster"
import { changePasswordSchema, PASSWORD_MIN_LENGTH } from "@/types/account"
import { PASSWORD_MAX_LENGTH } from "@/types/auth"

type FieldName = "currentPassword" | "newPassword" | "confirmPassword"
type FieldErrors = Partial<Record<FieldName, string>>

const FIELDS: { name: FieldName; label: string; autoComplete: string; helper?: string }[] = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  {
    name: "newPassword",
    label: "New password",
    autoComplete: "new-password",
    helper: `${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters`,
  },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
]

export function ChangePasswordForm() {
  const router = useRouter()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(form)))
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({
        currentPassword: errors.currentPassword?.[0],
        newPassword: errors.newPassword?.[0],
        confirmPassword: errors.confirmPassword?.[0],
      })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await changePassword(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't change password", description: result.error, closable: true })
        return
      }
      form.reset()
      // No full-page redirect, so the toast survives the navigation to /login.
      await signOut({ redirect: false })
      toaster.create({ type: "success", title: "Password changed. Please log in again." })
      router.replace("/login")
      router.refresh()
    })
  }

  return (
    <Stack asChild gap="4" maxW="md">
      <form onSubmit={handleSubmit} noValidate>
        {FIELDS.map((field) => (
          <Field.Root key={field.name} invalid={!!fieldErrors[field.name]} required>
            <Field.Label>
              {field.label}
              <Field.RequiredIndicator />
            </Field.Label>
            <Input name={field.name} type="password" autoComplete={field.autoComplete} maxLength={PASSWORD_MAX_LENGTH} />
            {field.helper && <Field.HelperText>{field.helper}</Field.HelperText>}
            <Field.ErrorText>{fieldErrors[field.name]}</Field.ErrorText>
          </Field.Root>
        ))}
        <HStack justify="flex-end">
          <Button type="submit" colorPalette="green" loading={isPending} loadingText="Changing">
            Change password
          </Button>
        </HStack>
      </form>
    </Stack>
  )
}
