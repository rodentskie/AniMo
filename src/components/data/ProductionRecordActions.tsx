"use client"

import { HStack, IconButton } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuPencil, LuTrash2 } from "react-icons/lu"
import { deleteProductionRecord } from "@/actions/production"
import { ConfirmDeleteDialog } from "@/components/locations/ConfirmDeleteDialog"
import { toaster } from "@/components/ui/toaster"
import { useProductionFormStore } from "@/stores/production-form"
import { IRRIGATION_LABELS, type ProductionRecordRow } from "@/types/production"

interface ProductionRecordActionsProps {
  record: ProductionRecordRow
  canUpdate: boolean
  canDelete: boolean
}

export function ProductionRecordActions({ record, canUpdate, canDelete }: ProductionRecordActionsProps) {
  const [isPending, startTransition] = useTransition()
  const edit = useProductionFormStore((state) => state.edit)
  const editingId = useProductionFormStore((state) => state.editingId)
  const reset = useProductionFormStore((state) => state.reset)
  const name = `${record.year} · ${IRRIGATION_LABELS[record.irrigation]}`

  function handleDelete(): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await deleteProductionRecord(record.id)
        if (!result.success) {
          toaster.create({ type: "error", title: "Couldn't delete record", description: result.error, closable: true })
          resolve(false)
          return
        }
        if (editingId === record.id) reset()
        toaster.create({ type: "success", title: "Record deleted", description: name })
        resolve(true)
      })
    })
  }

  return (
    <HStack gap="1" justify="flex-end">
      {canUpdate && (
        <IconButton
          aria-label={`Edit ${name}`}
          title="Edit"
          size="xs"
          variant="ghost"
          disabled={isPending}
          onClick={() => edit(record)}
        >
          <LuPencil />
        </IconButton>
      )}
      {canDelete && (
        <ConfirmDeleteDialog
          name={name}
          title="Delete record"
          isPending={isPending}
          onConfirm={handleDelete}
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
