import { Badge, Table, Text } from "@chakra-ui/react"
import { ModelRowActions } from "@/components/models/ModelRowActions"
import { formatModelOrder, type ModelRow } from "@/types/model"

interface ModelsTableProps {
  models: ModelRow[]
  canUpdate: boolean
  canActivate: boolean
  canDelete: boolean
}

// Fixed time zone so the date doesn't depend on the server's (UTC on Vercel).
const DATE_FORMAT = new Intl.DateTimeFormat("en-PH", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Manila",
})

export function ModelsTable({ models, canUpdate, canActivate, canDelete }: ModelsTableProps) {
  const showActions = canUpdate || canActivate || canDelete

  if (models.length === 0) {
    return <Text color="fg.muted">No models yet.</Text>
  }

  return (
    <Table.ScrollArea borderWidth="1px" rounded="md">
      <Table.Root size="sm" interactive>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Name</Table.ColumnHeader>
            <Table.ColumnHeader>Order</Table.ColumnHeader>
            <Table.ColumnHeader>Status</Table.ColumnHeader>
            <Table.ColumnHeader>Created</Table.ColumnHeader>
            {showActions && <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {models.map((model) => (
            <Table.Row key={model.id}>
              <Table.Cell>{model.name}</Table.Cell>
              <Table.Cell fontFamily="mono">{formatModelOrder(model)}</Table.Cell>
              <Table.Cell>{model.isActive && <Badge colorPalette="green">Active</Badge>}</Table.Cell>
              <Table.Cell>{DATE_FORMAT.format(model.createdAt)}</Table.Cell>
              {showActions && (
                <Table.Cell textAlign="end">
                  <ModelRowActions
                    model={model}
                    canUpdate={canUpdate}
                    canActivate={canActivate}
                    canDelete={canDelete}
                  />
                </Table.Cell>
              )}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
