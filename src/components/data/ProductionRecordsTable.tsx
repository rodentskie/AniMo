"use client"

import {
  Badge,
  ButtonGroup,
  Card,
  chakra,
  EmptyState,
  Flex,
  HStack,
  IconButton,
  NativeSelect,
  Pagination,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { useMemo, useState } from "react"
import { LuChevronLeft, LuChevronRight, LuSearchX } from "react-icons/lu"
import { ProductionRecordActions } from "@/components/data/ProductionRecordActions"
import { RecordsToolbar } from "@/components/data/RecordsToolbar"
import { toaster } from "@/components/ui/toaster"
import { downloadCsv, todayStamp, toCsv, toFileSlug } from "@/lib/csv-export"
import { filterAndSortRecords, type RecordFilters } from "@/lib/production-records-view"
import { downloadXlsx, type XlsxColumn } from "@/lib/xlsx-export"
import { IRRIGATION_LABELS, type ProductionRecordRow } from "@/types/production"

interface ProductionRecordsTableProps {
  locationName: string
  records: ProductionRecordRow[]
  canUpdate: boolean
  canDelete: boolean
}

const PAGE_SIZES = [15, 30, 50] as const
type PageSize = (typeof PAGE_SIZES)[number]

const DEFAULT_FILTERS: RecordFilters = { query: "", irrigation: "ALL", sort: "year-desc" }
const CSV_HEADER = ["year", "location", "irrigation", "production_mt"]
const XLSX_COLUMNS: XlsxColumn[] = [
  { header: "Year" },
  { header: "Location" },
  { header: "Irrigation Status" },
  { header: "Production (MT)", numFmt: "#,##0.00" },
]

const PRODUCTION_FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function exportCsv(locationName: string, rows: ProductionRecordRow[]) {
  const csv = toCsv(
    CSV_HEADER,
    rows.map((row) => [row.year, locationName, IRRIGATION_LABELS[row.irrigation], row.production]),
  )
  downloadCsv(`animo-production-${toFileSlug(locationName)}-${todayStamp()}.csv`, csv)
}

function exportXlsx(locationName: string, rows: ProductionRecordRow[]): Promise<void> {
  return downloadXlsx(`animo-production-${toFileSlug(locationName)}-${todayStamp()}.xlsx`, {
    name: "Production",
    columns: XLSX_COLUMNS,
    rows: rows.map((row) => [row.year, locationName, IRRIGATION_LABELS[row.irrigation], Number(row.production)]),
  })
}

interface PageSizeSelectProps {
  value: PageSize
  onChange: (value: PageSize) => void
}

function PageSizeSelect({ value, onChange }: PageSizeSelectProps) {
  return (
    <HStack gap="2">
      <chakra.label htmlFor="records-page-size" textStyle="sm" color="fg.muted" whiteSpace="nowrap">
        Rows per page
      </chakra.label>
      <NativeSelect.Root size="sm" width="20">
        <NativeSelect.Field
          id="records-page-size"
          value={value}
          onChange={(event) => {
            const size = PAGE_SIZES.find((option) => option === Number(event.currentTarget.value))
            if (size) onChange(size)
          }}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </HStack>
  )
}

interface RecordsPaginationProps {
  count: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
}

function RecordsPagination({ count, page, pageSize, onPageChange }: RecordsPaginationProps) {
  return (
    <Pagination.Root
      count={count}
      page={page}
      pageSize={pageSize}
      onPageChange={(details) => onPageChange(details.page)}
      alignSelf="center"
    >
      <ButtonGroup variant="ghost" size="sm" attached={false} gap="1">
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
  )
}

function NoMatches() {
  return (
    <EmptyState.Root size="sm">
      <EmptyState.Content>
        <EmptyState.Indicator>
          <LuSearchX />
        </EmptyState.Indicator>
        <EmptyState.Title>No records match your filters.</EmptyState.Title>
      </EmptyState.Content>
    </EmptyState.Root>
  )
}

export function ProductionRecordsTable({ locationName, records, canUpdate, canDelete }: ProductionRecordsTableProps) {
  const [filters, setFilters] = useState<RecordFilters>(DEFAULT_FILTERS)
  const [pageSize, setPageSize] = useState<PageSize>(PAGE_SIZES[0])
  const [page, setPage] = useState(1)
  const [isExportingExcel, setIsExportingExcel] = useState(false)
  const showActions = canUpdate || canDelete

  const matching = useMemo(
    () => filterAndSortRecords(records, locationName, filters),
    [records, locationName, filters],
  )
  // A delete can shrink the list below the current page, so clamp instead of showing an empty page.
  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visible = matching.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function changeFilters(next: RecordFilters) {
    setFilters(next)
    setPage(1)
  }

  async function handleExcelDownload() {
    setIsExportingExcel(true)
    try {
      await exportXlsx(locationName, matching)
    } catch (error) {
      console.error(error)
      toaster.create({ type: "error", title: "Couldn't create the Excel file", description: "Please try again.", closable: true })
    } finally {
      setIsExportingExcel(false)
    }
  }

  function changePageSize(next: PageSize) {
    setPageSize(next)
    setPage(1)
  }

  return (
    <Stack gap="4">
      <RecordsToolbar
        filters={filters}
        canDownload={matching.length > 0}
        isExportingExcel={isExportingExcel}
        onChange={changeFilters}
        onDownload={() => exportCsv(locationName, matching)}
        onDownloadExcel={handleExcelDownload}
      />
      <Card.Root>
        <Card.Header>
          <Flex justify="space-between" align="center" gap="3" wrap="wrap">
            <Text fontFamily="mono" textStyle="sm" color="fg.muted" aria-live="polite">
              Showing {visible.length} of {matching.length} matching records
            </Text>
            <PageSizeSelect value={pageSize} onChange={changePageSize} />
          </Flex>
        </Card.Header>
        <Card.Body gap="4">
          {records.length === 0 ? (
            <Text color="fg.muted">No records for this province yet.</Text>
          ) : visible.length === 0 ? (
            <NoMatches />
          ) : (
            <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="lg">
              <Table.Root size="sm" interactive>
                <Table.Header>
                  <Table.Row bg="bg.subtle">
                    <Table.ColumnHeader>Year</Table.ColumnHeader>
                    <Table.ColumnHeader>Location</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">Production (Metric Tons)</Table.ColumnHeader>
                    <Table.ColumnHeader>Irrigation Status</Table.ColumnHeader>
                    {showActions && <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {visible.map((record) => (
                    <Table.Row key={record.id}>
                      <Table.Cell fontWeight="bold">{record.year}</Table.Cell>
                      <Table.Cell>{locationName}</Table.Cell>
                      <Table.Cell textAlign="end" fontFamily="mono" whiteSpace="nowrap">
                        {PRODUCTION_FORMAT.format(Number(record.production))}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          variant="subtle"
                          colorPalette={record.irrigation === "IRRIGATED" ? "brand" : "accent"}
                        >
                          {IRRIGATION_LABELS[record.irrigation]}
                        </Badge>
                      </Table.Cell>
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
          {matching.length > pageSize && (
            <RecordsPagination
              count={matching.length}
              page={currentPage}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          )}
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
