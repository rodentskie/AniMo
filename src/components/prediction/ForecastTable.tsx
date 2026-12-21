import { Table } from "@chakra-ui/react"
import { formatMt } from "@/lib/outlook-text"
import type { ForecastPointRow } from "@/types/prediction"

interface ForecastTableProps {
  points: ForecastPointRow[]
}

const formatBound = (value: number | null) => (value === null ? "—" : formatMt(value))

export function ForecastTable({ points }: ForecastTableProps) {
  return (
    <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="md">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader textAlign="end">Estimated Year</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Estimated Production (MT)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Lower 95% Bound</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Upper 95% Bound</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body fontFamily="mono">
          {points.map((point) => (
            <Table.Row key={point.year}>
              <Table.Cell textAlign="end">{point.year}</Table.Cell>
              <Table.Cell textAlign="end" fontWeight="semibold" whiteSpace="nowrap">
                {formatMt(point.production)}
              </Table.Cell>
              <Table.Cell textAlign="end" whiteSpace="nowrap">
                {formatBound(point.lowerBound)}
              </Table.Cell>
              <Table.Cell textAlign="end" whiteSpace="nowrap">
                {formatBound(point.upperBound)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
