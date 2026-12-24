"use client"

import { Breadcrumb, Button, Card, Flex, Grid, Heading, HStack, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LuFileSpreadsheet, LuPrinter } from "react-icons/lu"
import { LocationSelect, type LocationOption } from "@/components/data/LocationSelect"
import { IrrigationSelect } from "@/components/prediction/IrrigationSelect"
import { usePrintLightMode } from "@/hooks/use-print-light-mode"
import { downloadCsv, toCsv } from "@/lib/csv-export"
import type { SeriesIrrigation } from "@/types/production"
import type { ReportCsv } from "@/types/report"

interface ReportHeaderProps {
  locations: LocationOption[]
  selectedLocationId: string | null
  irrigation: SeriesIrrigation
  // Null when there is no estimate to report; both buttons are disabled then.
  csv: ReportCsv | null
}

function useReportParams(): (locationId: string, irrigation: SeriesIrrigation) => void {
  const router = useRouter()
  const pathname = usePathname()
  return (locationId, irrigation) => {
    const query = new URLSearchParams({ locationId, irrigation })
    router.replace(`${pathname}?${query.toString()}`, { scroll: false })
  }
}

function PageTitle() {
  return (
    <Stack gap="3">
      <Breadcrumb.Root size="sm">
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link asChild>
              <NextLink href="/">Home</NextLink>
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator>/</Breadcrumb.Separator>
          <Breadcrumb.Item>
            <Breadcrumb.CurrentLink>Report Generator</Breadcrumb.CurrentLink>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <Stack gap="1">
        <Heading as="h1" size={{ base: "2xl", md: "3xl" }} color="fg.heading">
          Report Generation &amp; Downloads
        </Heading>
        <Text color="fg.muted">
          Print the complete statistical report (use{" "}
          <Text as="strong" color="fg" fontWeight="semibold">
            Save as PDF
          </Text>{" "}
          in the print dialog) or export raw and estimated figures as CSV.
        </Text>
      </Stack>
    </Stack>
  )
}

export function ReportHeader({ locations, selectedLocationId, irrigation, csv }: ReportHeaderProps) {
  const setParams = useReportParams()
  usePrintLightMode()

  function handleCsv() {
    if (!csv) return
    downloadCsv(csv.fileName, toCsv(csv.header, csv.rows))
  }

  return (
    <Card.Root variant="elevated" _print={{ display: "none" }}>
      <Card.Body gap="6">
        <Flex gap="4" justify="space-between" align={{ base: "stretch", md: "flex-end" }} direction={{ base: "column", md: "row" }}>
          <PageTitle />
          <HStack gap="2" flexShrink="0" wrap="wrap">
            <Button variant="outline" onClick={() => window.print()} disabled={!csv}>
              <LuPrinter /> Print Report
            </Button>
            <Button variant="subtle" colorPalette="brand" onClick={handleCsv} disabled={!csv}>
              <LuFileSpreadsheet /> Export as CSV
            </Button>
          </HStack>
        </Flex>
        {selectedLocationId && (
          <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="4">
            <LocationSelect
              options={locations}
              value={selectedLocationId}
              onChange={(locationId) => setParams(locationId, irrigation)}
            />
            <IrrigationSelect value={irrigation} onChange={(value) => setParams(selectedLocationId, value)} />
          </Grid>
        )}
      </Card.Body>
    </Card.Root>
  )
}
