"use client"

import { Grid, NativeSelect, Stack } from "@chakra-ui/react"
import { useMemo } from "react"
import { HistoricalVsEstimatedChart } from "@/components/charts/HistoricalVsEstimatedChart"
import { IrrigationComparisonChart } from "@/components/charts/IrrigationComparisonChart"
import { LocationComparisonChart } from "@/components/charts/LocationComparisonChart"
import { ProductionTrendChart } from "@/components/charts/ProductionTrendChart"
import { YoyChangeChart } from "@/components/charts/YoyChangeChart"
import { VisualizationFilters } from "@/components/visualizations/VisualizationFilters"
import {
  filterByLocationAndYear,
  historicalVsEstimated,
  irrigationComparison,
  locationComparison,
  totalsByYear,
  yoyChanges,
  type ChartFilters,
} from "@/lib/visualizations"
import { useVisualizationsStore } from "@/stores/visualizations"
import { IRRIGATION_FILTER_LABELS, type LatestPredictionData, type LocationChip, type ProductionPoint, type YearRange } from "@/types/charts"
import { IRRIGATION_LABELS, IRRIGATION_STATUSES, irrigationSchema, type Irrigation } from "@/types/production"

interface VisualizationsViewProps {
  locations: LocationChip[]
  records: ProductionPoint[]
  predictions: LatestPredictionData[]
  bounds: YearRange
  canEstimate: boolean
}

function useChartFilters(locations: LocationChip[], bounds: YearRange): ChartFilters {
  const excluded = useVisualizationsStore((state) => state.excludedLocationIds)
  const irrigation = useVisualizationsStore((state) => state.irrigation)
  const fromYear = useVisualizationsStore((state) => state.fromYear)
  const toYear = useVisualizationsStore((state) => state.toYear)

  return useMemo(() => {
    const from = Math.max(bounds.from, Math.min(fromYear ?? bounds.from, bounds.to))
    const to = Math.min(bounds.to, Math.max(toYear ?? bounds.to, from))
    return {
      locationIds: locations.filter((location) => !excluded.includes(location.id)).map((location) => location.id),
      irrigation,
      range: { from, to },
    }
  }, [locations, bounds, excluded, irrigation, fromYear, toYear])
}

function EstimateIrrigationSelect({ value, onChange }: { value: Irrigation; onChange: (value: Irrigation) => void }) {
  return (
    <NativeSelect.Root size="xs" width="auto">
      <NativeSelect.Field
        aria-label="Irrigation status for the estimate"
        value={value}
        onChange={(event) => {
          const parsed = irrigationSchema.safeParse(event.currentTarget.value)
          if (parsed.success) onChange(parsed.data)
        }}
      >
        {IRRIGATION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {IRRIGATION_LABELS[status]}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  )
}

interface EstimateSectionProps {
  location: LocationChip
  records: ProductionPoint[]
  predictions: LatestPredictionData[]
  filters: ChartFilters
  canEstimate: boolean
}

// Chart 2 covers one location (the first selected) and one irrigation status.
function EstimateSection({ location, records, predictions, filters, canEstimate }: EstimateSectionProps) {
  const estimateIrrigation = useVisualizationsStore((state) => state.estimateIrrigation)
  const setEstimateIrrigation = useVisualizationsStore((state) => state.setEstimateIrrigation)
  const irrigation = filters.irrigation === "ALL" ? estimateIrrigation : filters.irrigation

  const prediction =
    predictions.find((item) => item.locationId === location.id && item.irrigation === irrigation) ?? null
  const data = useMemo(() => {
    if (!prediction) return []
    const series = records.filter((record) => record.locationId === location.id)
    return historicalVsEstimated(totalsByYear(series, irrigation), prediction, filters.range)
  }, [prediction, records, location.id, irrigation, filters.range])

  return (
    <HistoricalVsEstimatedChart
      number={2}
      locationId={location.id}
      locationLabel={location.label}
      irrigation={irrigation}
      prediction={prediction}
      data={data}
      canEstimate={canEstimate}
      extraActions={
        filters.irrigation === "ALL" ? (
          <EstimateIrrigationSelect value={estimateIrrigation} onChange={setEstimateIrrigation} />
        ) : null
      }
    />
  )
}

export function VisualizationsView({ locations, records, predictions, bounds, canEstimate }: VisualizationsViewProps) {
  const filters = useChartFilters(locations, bounds)
  const chartType = useVisualizationsStore((state) => state.trendChartType)
  const setChartType = useVisualizationsStore((state) => state.setTrendChartType)
  const resetCount = useVisualizationsStore((state) => state.resetCount)

  const selected = useMemo(() => filterByLocationAndYear(records, filters), [records, filters])
  const selectedLocations = locations.filter((location) => filters.locationIds.includes(location.id))
  const totals = useMemo(() => totalsByYear(selected, filters.irrigation), [selected, filters.irrigation])
  const byLocation = useMemo(
    () => locationComparison(selected, filters.irrigation, filters.locationIds),
    [selected, filters.irrigation, filters.locationIds],
  )
  const byIrrigation = useMemo(() => irrigationComparison(selected, filters.irrigation), [selected, filters.irrigation])
  const changes = useMemo(() => yoyChanges(totals), [totals])

  const scope = `${selectedLocations.length} location${selectedLocations.length === 1 ? "" : "s"} · ${IRRIGATION_FILTER_LABELS[filters.irrigation]} · ${filters.range.from}–${filters.range.to}`

  return (
    <Stack gap="6">
      <VisualizationFilters locations={locations} bounds={bounds} range={filters.range} />
      <ProductionTrendChart
        number={1}
        subtitle={`Year (x) vs. total production in MT (y) · ${scope}`}
        data={totals}
        chartType={chartType}
        onChartTypeChange={setChartType}
        zoomKey={resetCount}
      />
      {selectedLocations[0] && (
        <EstimateSection
          location={selectedLocations[0]}
          records={records}
          predictions={predictions}
          filters={filters}
          canEstimate={canEstimate}
        />
      )}
      <LocationComparisonChart
        number={3}
        subtitle={`Production per location in MT · ${scope}`}
        locations={selectedLocations}
        data={byLocation}
      />
      <Grid templateColumns={{ base: "1fr", lg: "repeat(2, minmax(0, 1fr))" }} gap="6">
        <IrrigationComparisonChart
          number={4}
          subtitle={`Irrigated vs. Non-irrigated, summed · ${scope}`}
          data={byIrrigation}
          irrigation={filters.irrigation}
        />
        <YoyChangeChart number={5} subtitle={`Year-over-year change of the total · ${scope}`} data={changes} />
      </Grid>
    </Stack>
  )
}
