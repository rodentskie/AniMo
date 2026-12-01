import { Card, Table, Text } from "@chakra-ui/react"
import { ProductionRecordActions } from "@/components/data/ProductionRecordActions"
import { IRRIGATION_LABELS, type ProductionRecordRow } from "@/types/production"

interface ProductionRecordsTableProps {
  locationName: string
  records: ProductionRecordRow[]
  canUpdate: boolean
  canDelete: boolean
}

const PRODUCTION_FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })

export function ProductionRecordsTable({ locationName, records, canUpdate, canDelete }: ProductionRecordsTableProps) {
  const showActions = canUpdate || canDelete

  return (
    <Card.Root>
      <Card.Header>
        <Card.Title>Records</Card.Title>
        <Card.Description>{locationName}</Card.Description>
      </Card.Header>
      <Card.Body>
        {records.length === 0 ? (
          <Text color="fg.muted">No records for this province yet.</Text>
        ) : (
          <Table.ScrollArea borderWidth="1px" rounded="md" maxH="md">
            <Table.Root size="sm" interactive stickyHeader>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Year</Table.ColumnHeader>
                  <Table.ColumnHeader>Irrigation</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Production (MT)</Table.ColumnHeader>
                  {showActions && <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {records.map((record) => (
                  <Table.Row key={record.id}>
                    <Table.Cell>{record.year}</Table.Cell>
                    <Table.Cell>{IRRIGATION_LABELS[record.irrigation]}</Table.Cell>
                    <Table.Cell textAlign="end">{PRODUCTION_FORMAT.format(Number(record.production))}</Table.Cell>
                    {showActions && (
                      <Table.Cell textAlign="end">
                        <ProductionRecordActions record={record} canUpdate={canUpdate} canDelete={canDelete} />
                      </Table.Cell>
                    )}
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </Card.Body>
    </Card.Root>
  )
}
