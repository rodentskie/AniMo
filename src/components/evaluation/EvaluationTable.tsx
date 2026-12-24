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
    <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="lg" bg="bg.panel">
      <Table.Root size="sm" interactive>
        <Table.Header bg="bg.subtle">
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
              <Table.Cell fontWeight="semibold">{point.year}</Table.Cell>
              <Table.Cell textAlign="end" fontFamily="mono" whiteSpace="nowrap">{FORMAT.format(point.actual)}</Table.Cell>
              <Table.Cell textAlign="end" fontFamily="mono" whiteSpace="nowrap">{FORMAT.format(point.predicted)}</Table.Cell>
              <Table.Cell textAlign="end" fontFamily="mono" whiteSpace="nowrap">{SIGNED_FORMAT.format(point.predicted - point.actual)}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
