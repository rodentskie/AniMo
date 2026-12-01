"use client"

import { Button, Checkbox, CloseButton, Dialog, Field, Fieldset, Input, Portal, SimpleGrid, Stack } from "@chakra-ui/react"
import { useState, useTransition, type FormEvent, type ReactNode } from "react"
import { z } from "zod"
import { LuPlus } from "react-icons/lu"
import { createUser, updateUser } from "@/actions/users"
import { toaster } from "@/components/ui/toaster"
import type { ActionResult } from "@/types/location"
import { createUserSchema, updateUserSchema, type RoleOption, type UserRow } from "@/types/user"

type FieldName = "firstName" | "lastName" | "email" | "password" | "roleIds"
type FieldErrors = Partial<Record<FieldName, string>>

interface UserFormDialogProps {
  roles: RoleOption[]
  user?: UserRow
  trigger?: ReactNode
}

function readForm(form: HTMLFormElement) {
  const formData = new FormData(form)
  return {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleIds: formData.getAll("roleIds"),
  }
}

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const field = issue.path[0] as FieldName
    errors[field] ??= issue.message
  }
  return errors
}

export function UserFormDialog({ roles, user, trigger }: UserFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()
  const isEdit = user !== undefined
  const assignedRoleIds = new Set(user?.roles.map((role) => role.id))

  // Validates the form and returns the server call to run, or null after showing field errors.
  function prepareSave(values: ReturnType<typeof readForm>): (() => Promise<ActionResult<unknown>>) | null {
    if (isEdit) {
      const parsed = updateUserSchema.safeParse(values)
      if (parsed.success) return () => updateUser(user.id, parsed.data)
      setFieldErrors(toFieldErrors(parsed.error))
      return null
    }
    const parsed = createUserSchema.safeParse(values)
    if (parsed.success) return () => createUser(parsed.data)
    setFieldErrors(toFieldErrors(parsed.error))
    return null
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const save = prepareSave(readForm(event.currentTarget))
    if (!save) return

    setFieldErrors({})
    startTransition(async () => {
      const result = await save()
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't save user", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: isEdit ? "User updated" : "User added" })
      setOpen(false)
    })
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        setOpen(details.open)
        if (!details.open) setFieldErrors({})
      }}
    >
      <Dialog.Trigger asChild>
        {trigger ?? (
          <Button colorPalette="green">
            <LuPlus />
            Add user
          </Button>
        )}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content asChild>
            <form onSubmit={handleSubmit} noValidate>
              <Dialog.Header>
                <Dialog.Title>{isEdit ? "Edit user" : "Add user"}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                    <Field.Root invalid={!!fieldErrors.firstName} required>
                      <Field.Label>
                        First name
                        <Field.RequiredIndicator />
                      </Field.Label>
                      <Input name="firstName" defaultValue={user?.firstName} autoComplete="off" />
                      <Field.ErrorText>{fieldErrors.firstName}</Field.ErrorText>
                    </Field.Root>
                    <Field.Root invalid={!!fieldErrors.lastName} required>
                      <Field.Label>
                        Last name
                        <Field.RequiredIndicator />
                      </Field.Label>
                      <Input name="lastName" defaultValue={user?.lastName} autoComplete="off" />
                      <Field.ErrorText>{fieldErrors.lastName}</Field.ErrorText>
                    </Field.Root>
                  </SimpleGrid>
                  {isEdit ? (
                    <Field.Root disabled>
                      <Field.Label>Email</Field.Label>
                      <Input value={user.email} readOnly />
                    </Field.Root>
                  ) : (
                    <>
                      <Field.Root invalid={!!fieldErrors.email} required>
                        <Field.Label>
                          Email
                          <Field.RequiredIndicator />
                        </Field.Label>
                        <Input name="email" type="email" autoComplete="off" />
                        <Field.ErrorText>{fieldErrors.email}</Field.ErrorText>
                      </Field.Root>
                      <Field.Root invalid={!!fieldErrors.password} required>
                        <Field.Label>
                          Temporary password
                          <Field.RequiredIndicator />
                        </Field.Label>
                        <Input name="password" type="password" autoComplete="new-password" />
                        <Field.HelperText>Share it with the user so they can log in and change it.</Field.HelperText>
                        <Field.ErrorText>{fieldErrors.password}</Field.ErrorText>
                      </Field.Root>
                    </>
                  )}
                  <Fieldset.Root invalid={!!fieldErrors.roleIds}>
                    <Fieldset.Legend>Roles</Fieldset.Legend>
                    <Stack gap="2">
                      {roles.map((role) => (
                        <Checkbox.Root
                          key={role.id}
                          name="roleIds"
                          value={role.id}
                          defaultChecked={assignedRoleIds.has(role.id)}
                          colorPalette="green"
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control />
                          <Checkbox.Label>
                            {role.name}
                            {role.description && ` — ${role.description}`}
                          </Checkbox.Label>
                        </Checkbox.Root>
                      ))}
                    </Stack>
                    <Fieldset.ErrorText>{fieldErrors.roleIds}</Fieldset.ErrorText>
                  </Fieldset.Root>
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline" disabled={isPending}>
                    Cancel
                  </Button>
                </Dialog.ActionTrigger>
                <Button type="submit" colorPalette="green" loading={isPending} loadingText="Saving">
                  Save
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
