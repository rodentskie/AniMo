"use client"

import { Badge, Button, ButtonGroup, IconButton, Pagination, Stack, Table, Text } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { LuChevronLeft, LuChevronRight } from "react-icons/lu"
import { MessageDialog } from "@/components/settings/MessageDialog"
import type { ContactMessageRow } from "@/types/contact"

interface MessagesTableProps {
  messages: ContactMessageRow[]
  count: number
  page: number
  pageSize: number
  canDelete: boolean
}

export function MessagesTable({ messages, count, page, pageSize, canDelete }: MessagesTableProps) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = messages.find((message) => message.id === selectedId)

  if (count === 0) return <Text color="fg.muted">No messages yet.</Text>

  return (
    <Stack gap="4">
      <Table.ScrollArea borderWidth="1px" rounded="md">
        <Table.Root size="sm" interactive>
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Received</Table.ColumnHeader>
              <Table.ColumnHeader>From</Table.ColumnHeader>
              <Table.ColumnHeader>Subject</Table.ColumnHeader>
              <Table.ColumnHeader>Status</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {messages.map((message) => (
              <Table.Row key={message.id} cursor="pointer" onClick={() => setSelectedId(message.id)}>
                <Table.Cell whiteSpace="nowrap">{message.receivedAt}</Table.Cell>
                <Table.Cell>
                  <Text fontWeight={message.isRead ? "normal" : "semibold"}>{message.name}</Text>
                  <Text color="fg.muted" fontSize="xs">
                    {message.email}
                  </Text>
                </Table.Cell>
                <Table.Cell>
                  {/* Keyboard access to the row: the click bubbles up to it. */}
                  <Button
                    variant="plain"
                    size="sm"
                    h="auto"
                    px="0"
                    textAlign="start"
                    whiteSpace="normal"
                    wordBreak="break-word"
                    fontWeight={message.isRead ? "normal" : "semibold"}
                  >
                    {message.subject}
                  </Button>
                </Table.Cell>
                <Table.Cell>
                  {message.isRead ? <Text color="fg.muted">Read</Text> : <Badge colorPalette="accent">Unread</Badge>}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>

      {count > pageSize && (
        <Pagination.Root
          count={count}
          page={page}
          pageSize={pageSize}
          onPageChange={(details) => router.push(`/settings/messages?page=${details.page}`)}
          alignSelf="center"
        >
          <ButtonGroup variant="ghost" size="sm" gap="1">
            <Pagination.PrevTrigger asChild>
              <IconButton aria-label="Previous page">
                <LuChevronLeft />
              </IconButton>
            </Pagination.PrevTrigger>
            <Pagination.Items
              render={(item) => (
                <IconButton variant={{ base: "ghost", _selected: "outline" }}>{item.value}</IconButton>
              )}
            />
            <Pagination.NextTrigger asChild>
              <IconButton aria-label="Next page">
                <LuChevronRight />
              </IconButton>
            </Pagination.NextTrigger>
          </ButtonGroup>
        </Pagination.Root>
      )}

      {selected && (
        <MessageDialog
          key={selected.id}
          message={selected}
          canDelete={canDelete}
          onClose={() => setSelectedId(null)}
        />
      )}
    </Stack>
  )
}
