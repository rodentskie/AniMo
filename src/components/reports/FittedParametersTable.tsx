import { Table, Text } from "@chakra-ui/react"
import { FITTED_UNAVAILABLE, fittedTableRows } from "@/lib/fitted-params"
import type { ModelOrder } from "@/types/model"
import type { FittedParameters } from "@/types/prediction"

interface FittedParametersTableProps {
  order: ModelOrder
  fit: FittedParameters
}

export function FittedParametersTable({ order, fit }: FittedParametersTableProps) {
  const rows = fittedTableRows(order, fit)
  if (rows.length === 0) return <Text color="fg.muted">{FITTED_UNAVAILABLE}</Text>

  return (
    <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="md" _print={{ breakInside: "avoid" }}>
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader>Coefficient</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Value</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row) => (
            <Table.Row key={row.label}>
              <Table.Cell>{row.label}</Table.Cell>
              <Table.Cell textAlign="end" fontFamily="mono" whiteSpace="nowrap">
                {row.value}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
