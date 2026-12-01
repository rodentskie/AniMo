"use client"

import { HStack, IconButton } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuCircleCheck, LuPencil, LuTrash2 } from "react-icons/lu"
import { activateModel, deleteModel } from "@/actions/models"
import { ConfirmDeleteDialog } from "@/components/locations/ConfirmDeleteDialog"
import { ModelFormDialog } from "@/components/models/ModelFormDialog"
import { toaster } from "@/components/ui/toaster"
import type { ActionResult } from "@/types/location"
import type { ModelRow } from "@/types/model"

interface ModelRowActionsProps {
  model: ModelRow
  canUpdate: boolean
  canActivate: boolean
  canDelete: boolean
}

export function ModelRowActions({ model, canUpdate, canActivate, canDelete }: ModelRowActionsProps) {
  const [isPending, startTransition] = useTransition()
  const { name } = model

  function run(action: () => Promise<ActionResult<unknown>>, successTitle: string): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await action()
        if (!result.success) {
          toaster.create({ type: "error", title: "Action failed", description: result.error, closable: true })
          resolve(false)
          return
        }
        toaster.create({ type: "success", title: successTitle, description: name })
        resolve(true)
      })
    })
  }

  return (
    <HStack gap="1" justify="flex-end">
      {canUpdate && !model.hasPredictions && (
        <ModelFormDialog
          model={model}
          trigger={
            <IconButton aria-label={`Edit ${name}`} title="Edit" size="xs" variant="ghost" disabled={isPending}>
              <LuPencil />
            </IconButton>
          }
        />
      )}
      {canActivate && !model.isActive && (
        <IconButton
          aria-label={`Set ${name} as active`}
          title="Set active"
          size="xs"
          variant="ghost"
          disabled={isPending}
          onClick={() => run(() => activateModel(model.id), "Model activated")}
        >
          <LuCircleCheck />
        </IconButton>
      )}
      {canDelete && !model.hasPredictions && !model.isActive && (
        <ConfirmDeleteDialog
          name={name}
          title="Delete model"
          isPending={isPending}
          onConfirm={() => run(() => deleteModel(model.id), "Model deleted")}
          trigger={
            <IconButton
              aria-label={`Delete ${name}`}
              title="Delete"
              size="xs"
              variant="ghost"
              colorPalette="red"
              disabled={isPending}
            >
              <LuTrash2 />
            </IconButton>
          }
        />
      )}
    </HStack>
  )
}
