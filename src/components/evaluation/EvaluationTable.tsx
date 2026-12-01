import { Table } from "@chakra-ui/react"
import type { EvaluationPointRow } from "@/types/evaluation"

interface EvaluationTableProps {
  points: EvaluationPointRow[]
}

const FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const SIGNED_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
})

export function EvaluationTable({ points }: EvaluationTableProps) {
  return (
    <Table.ScrollArea borderWidth="1px" rounded="md">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Year</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Actual (MT)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Predicted (MT)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Error (MT)</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {points.map((point) => (
            <Table.Row key={point.year}>
              <Table.Cell>{point.year}</Table.Cell>
              <Table.Cell textAlign="end">{FORMAT.format(point.actual)}</Table.Cell>
              <Table.Cell textAlign="end">{FORMAT.format(point.predicted)}</Table.Cell>
              <Table.Cell textAlign="end">{SIGNED_FORMAT.format(point.predicted - point.actual)}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
