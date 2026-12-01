import { Table } from "@chakra-ui/react"
import type { ForecastPointRow } from "@/types/prediction"

interface ForecastTableProps {
  points: ForecastPointRow[]
}

const FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function formatRange({ lowerBound, upperBound }: ForecastPointRow): string {
  if (lowerBound === null || upperBound === null) return "—"
  return `${FORMAT.format(lowerBound)} – ${FORMAT.format(upperBound)}`
}

export function ForecastTable({ points }: ForecastTableProps) {
  return (
    <Table.ScrollArea borderWidth="1px" rounded="md">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Year</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Forecast (MT)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">95% range</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {points.map((point) => (
            <Table.Row key={point.year}>
              <Table.Cell>{point.year}</Table.Cell>
              <Table.Cell textAlign="end">{FORMAT.format(point.production)}</Table.Cell>
              <Table.Cell textAlign="end">{formatRange(point)}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
