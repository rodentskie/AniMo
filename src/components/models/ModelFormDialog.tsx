"use client"

import { Button, CloseButton, Dialog, Field, Input, Portal, SimpleGrid, Stack } from "@chakra-ui/react"
import { useState, useTransition, type FormEvent, type ReactNode } from "react"
import { z } from "zod"
import { LuPlus } from "react-icons/lu"
import { createModel, updateModel } from "@/actions/models"
import { toaster } from "@/components/ui/toaster"
import { MAX_D, MAX_P, MAX_Q, MODEL_NAME_MAX_LENGTH, modelSchema, type ModelOrder } from "@/types/model"

type FieldName = "name" | keyof ModelOrder
type FieldErrors = Partial<Record<FieldName, string>>

interface ModelFormDialogProps {
  model?: ModelOrder & { id: string; name: string }
  trigger?: ReactNode
}

const ORDER_FIELDS: { name: keyof ModelOrder; label: string; max: number }[] = [
  { name: "p", label: "p (AR)", max: MAX_P },
  { name: "d", label: "d (differencing)", max: MAX_D },
  { name: "q", label: "q (MA)", max: MAX_Q },
]

export function ModelFormDialog({ model, trigger }: ModelFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()
  const isEdit = model !== undefined

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = modelSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({ name: errors.name?.[0], p: errors.p?.[0], d: errors.d?.[0], q: errors.q?.[0] })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = isEdit ? await updateModel(model.id, parsed.data) : await createModel(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't save model", description: result.error, closable: true })
        return
      }
      toaster.create({ type: "success", title: isEdit ? "Model updated" : "Model added" })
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
            Add model
          </Button>
        )}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content asChild>
            <form onSubmit={handleSubmit} noValidate>
              <Dialog.Header>
                <Dialog.Title>{isEdit ? "Edit model" : "Add model"}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  <Field.Root invalid={!!fieldErrors.name} required>
                    <Field.Label>
                      Name
                      <Field.RequiredIndicator />
                    </Field.Label>
                    <Input name="name" maxLength={MODEL_NAME_MAX_LENGTH} defaultValue={model?.name ?? ""} />
                    <Field.ErrorText>{fieldErrors.name}</Field.ErrorText>
                  </Field.Root>
                  <SimpleGrid columns={3} gap="3">
                    {ORDER_FIELDS.map((field) => (
                      <Field.Root key={field.name} invalid={!!fieldErrors[field.name]} required>
                        <Field.Label>
                          {field.label}
                          <Field.RequiredIndicator />
                        </Field.Label>
                        <Input
                          name={field.name}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={field.max}
                          step={1}
                          defaultValue={model?.[field.name] ?? 0}
                        />
                        <Field.HelperText>0–{field.max}</Field.HelperText>
                        <Field.ErrorText>{fieldErrors[field.name]}</Field.ErrorText>
                      </Field.Root>
                    ))}
                  </SimpleGrid>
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
