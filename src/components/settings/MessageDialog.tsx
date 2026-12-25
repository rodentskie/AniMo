"use client"

import { Badge, Button, CloseButton, Dialog, Portal, Stack, Text } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuMail, LuMailOpen, LuReply, LuTrash2 } from "react-icons/lu"
import { deleteContactMessage, markContactMessageRead } from "@/actions/contact"
import { ConfirmDeleteDialog } from "@/components/locations/ConfirmDeleteDialog"
import { toaster } from "@/components/ui/toaster"
import type { ContactMessageRow } from "@/types/contact"
import type { ActionResult } from "@/types/location"

interface MessageDialogProps {
  message: ContactMessageRow
  canDelete: boolean
  onClose: () => void
}

function replyHref({ email, subject }: ContactMessageRow): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Re: ${subject}`)}`
}

export function MessageDialog({ message, canDelete, onClose }: MessageDialogProps) {
  const [isPending, startTransition] = useTransition()

  function run(action: () => Promise<ActionResult<unknown>>, successTitle: string): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await action()
        if (!result.success) {
          toaster.create({ type: "error", title: "Action failed", description: result.error, closable: true })
          resolve(false)
          return
        }
        toaster.create({ type: "success", title: successTitle, description: message.subject })
        resolve(true)
      })
    })
  }

  async function handleDelete(): Promise<boolean> {
    const isDeleted = await run(() => deleteContactMessage(message.id), "Message deleted")
    if (isDeleted) onClose()
    return isDeleted
  }

  return (
    <Dialog.Root open size="lg" scrollBehavior="inside" onOpenChange={(details) => !details.open && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Stack gap="1" pe="8">
                <Dialog.Title wordBreak="break-word">{message.subject}</Dialog.Title>
                <Text color="fg.muted" fontSize="sm" wordBreak="break-word">
                  {message.name} · {message.email}
                </Text>
                <Text color="fg.muted" fontSize="sm">
                  {message.receivedAt} {!message.isRead && <Badge colorPalette="accent">Unread</Badge>}
                </Text>
              </Stack>
            </Dialog.Header>
            <Dialog.Body>
              <Text whiteSpace="pre-wrap" wordBreak="break-word">
                {message.message}
              </Text>
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              {canDelete && (
                <ConfirmDeleteDialog
                  name={message.subject}
                  title="Delete message"
                  isPending={isPending}
                  onConfirm={handleDelete}
                  trigger={
                    <Button variant="ghost" colorPalette="red" disabled={isPending}>
                      <LuTrash2 /> Delete
                    </Button>
                  }
                />
              )}
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() =>
                  run(
                    () => markContactMessageRead(message.id, !message.isRead),
                    message.isRead ? "Marked as unread" : "Marked as read",
                  )
                }
              >
                {message.isRead ? <LuMail /> : <LuMailOpen />}
                {message.isRead ? "Mark as unread" : "Mark as read"}
              </Button>
              <Button asChild colorPalette="brand">
                <a href={replyHref(message)}>
                  <LuReply /> Reply by email
                </a>
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
