"use client"

import { Button, Card, Flex, HStack, IconButton, Input, InputGroup, NativeSelect } from "@chakra-ui/react"
import { LuArrowUpDown, LuDownload, LuSearch } from "react-icons/lu"
import {
  isIrrigationFilter,
  isRecordSort,
  RECORD_SORT_LABELS,
  RECORD_SORTS,
  REVERSED_SORT,
  type IrrigationFilter,
  type RecordFilters,
} from "@/lib/production-records-view"
import { IRRIGATION_LABELS, IRRIGATION_STATUSES } from "@/types/production"

const IRRIGATION_FILTER_LABELS: Record<IrrigationFilter, string> = { ALL: "All", ...IRRIGATION_LABELS }
const IRRIGATION_FILTERS: IrrigationFilter[] = ["ALL", ...IRRIGATION_STATUSES]

interface RecordsToolbarProps {
  filters: RecordFilters
  canDownload: boolean
  onChange: (filters: RecordFilters) => void
  isExportingExcel: boolean
  onDownload: () => void
  onDownloadExcel: () => void
}

export function RecordsToolbar({
  filters,
  canDownload,
  isExportingExcel,
  onChange,
  onDownload,
  onDownloadExcel,
}: RecordsToolbarProps) {
  return (
    <Card.Root size="sm">
      <Card.Body>
        <Flex gap="3" wrap="wrap" align="center">
          <InputGroup startElement={<LuSearch />} flex="1" minW={{ base: "full", md: "64" }}>
            <Input
              type="search"
              value={filters.query}
              onChange={(event) => onChange({ ...filters, query: event.target.value })}
              placeholder="Search location or year…"
              aria-label="Search records by location or year"
            />
          </InputGroup>
          <NativeSelect.Root width={{ base: "full", sm: "44" }}>
            <NativeSelect.Field
              aria-label="Irrigation status"
              value={filters.irrigation}
              onChange={(event) => {
                const value = event.currentTarget.value
                if (isIrrigationFilter(value)) onChange({ ...filters, irrigation: value })
              }}
            >
              {IRRIGATION_FILTERS.map((option) => (
                <option key={option} value={option}>
                  {IRRIGATION_FILTER_LABELS[option]}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
          <HStack gap="2" flex={{ base: "1", sm: "initial" }}>
            <IconButton
              aria-label="Reverse sort order"
              title="Reverse sort order"
              variant="outline"
              onClick={() => onChange({ ...filters, sort: REVERSED_SORT[filters.sort] })}
            >
              <LuArrowUpDown />
            </IconButton>
            <NativeSelect.Root width={{ base: "full", sm: "56" }}>
              <NativeSelect.Field
                aria-label="Sort records"
                value={filters.sort}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  if (isRecordSort(value)) onChange({ ...filters, sort: value })
                }}
              >
                {RECORD_SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {RECORD_SORT_LABELS[sort]}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </HStack>
          <Button variant="outline" disabled={!canDownload} onClick={onDownload} width={{ base: "full", sm: "auto" }}>
            <LuDownload />
            Download CSV
          </Button>
          <Button
            variant="outline"
            disabled={!canDownload}
            loading={isExportingExcel}
            loadingText="Preparing"
            onClick={onDownloadExcel}
            width={{ base: "full", sm: "auto" }}
          >
            <LuDownload />
            Download Excel
          </Button>
        </Flex>
      </Card.Body>
    </Card.Root>
  )
}
