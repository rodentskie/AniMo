"use client"

import { Button, CloseButton, Dialog, Field, Input, Portal, Stack, Text } from "@chakra-ui/react"
import { useState, type FormEvent, type ReactNode } from "react"
import { temporaryPasswordSchema } from "@/types/user"

interface ResetPasswordDialogProps {
  name: string
  trigger: ReactNode
  isPending: boolean
  onConfirm: (password: string) => Promise<boolean>
}

export function ResetPasswordDialog({ name, trigger, isPending, onConfirm }: ResetPasswordDialogProps) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = temporaryPasswordSchema.safeParse(new FormData(event.currentTarget).get("password"))
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    setError(undefined)
    if (await onConfirm(parsed.data)) setOpen(false)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        setOpen(details.open)
        if (!details.open) setError(undefined)
      }}
    >
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content asChild>
            <form onSubmit={handleSubmit} noValidate>
              <Dialog.Header>
                <Dialog.Title>Reset password</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  <Text>
                    Set a new temporary password for{" "}
                    <Text as="span" fontWeight="semibold">
                      {name}
                    </Text>
                    . They will be logged out of every device.
                  </Text>
                  <Field.Root invalid={!!error} required>
                    <Field.Label>
                      Temporary password
                      <Field.RequiredIndicator />
                    </Field.Label>
                    <Input name="password" type="password" autoComplete="new-password" disabled={isPending} />
                    <Field.ErrorText>{error}</Field.ErrorText>
                  </Field.Root>
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline" disabled={isPending}>
                    Cancel
                  </Button>
                </Dialog.ActionTrigger>
                <Button type="submit" colorPalette="green" loading={isPending} loadingText="Saving">
                  Reset password
                </Button>
              </Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
