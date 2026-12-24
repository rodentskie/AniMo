import { Badge, Stack, Table, Text } from "@chakra-ui/react"
import { ADF_DECISION_NOTE, adfInterpretation, adfStatus, CRITICAL_LEVELS, formatPValue, formatStatistic } from "@/lib/adf-text"
import { ADF_MAX_D, type DifferencingSuggestion } from "@/types/stationarity"

// Either the d = 0, 1, … results, or why the test couldn't run on this series.
export type ReportStationarity = { suggestion: DifferencingSuggestion } | { error: string }

function Summary({ suggestion }: { suggestion: DifferencingSuggestion }) {
  const last = suggestion.results[suggestion.results.length - 1]
  if (!last?.isStationary) {
    return <Text>The series is still non-stationary at d = {ADF_MAX_D}.</Text>
  }
  return (
    <Text>
      {suggestion.d === 0
        ? "The series is stationary without differencing (d = 0)."
        : `The series becomes stationary after differencing ${suggestion.d === 1 ? "once" : "twice"} (d = ${suggestion.d}).`}
    </Text>
  )
}

function ResultsTable({ suggestion }: { suggestion: DifferencingSuggestion }) {
  return (
    <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="md">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader textAlign="end">d</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">ADF Statistic</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">p-value</Table.ColumnHeader>
            {CRITICAL_LEVELS.map((level) => (
              <Table.ColumnHeader key={level} textAlign="end">
                Critical {level}
              </Table.ColumnHeader>
            ))}
            <Table.ColumnHeader textAlign="end">Lags</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Obs</Table.ColumnHeader>
            <Table.ColumnHeader>Result</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body fontFamily="mono">
          {suggestion.results.map((result) => {
            const status = adfStatus(result)
            return (
              <Table.Row key={result.d}>
                <Table.Cell textAlign="end">{result.d}</Table.Cell>
                <Table.Cell textAlign="end" fontWeight="semibold">
                  {formatStatistic(result.statistic)}
                </Table.Cell>
                <Table.Cell textAlign="end">{formatPValue(result.pValue)}</Table.Cell>
                {CRITICAL_LEVELS.map((level) => (
                  <Table.Cell key={level} textAlign="end">
                    {formatStatistic(result.criticalValues[level])}
                  </Table.Cell>
                ))}
                <Table.Cell textAlign="end">{result.usedLag}</Table.Cell>
                <Table.Cell textAlign="end">{result.nobs}</Table.Cell>
                <Table.Cell fontFamily="body">
                  <Badge colorPalette={status.colorPalette} variant="subtle">
                    {status.label}
                  </Badge>
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}

export function StationarityDiagnostics({ stationarity }: { stationarity: ReportStationarity }) {
  if ("error" in stationarity) {
    return <Text color="fg.muted">{stationarity.error}</Text>
  }
  const { suggestion } = stationarity
  const last = suggestion.results[suggestion.results.length - 1]
  return (
    <Stack gap="3">
      <ResultsTable suggestion={suggestion} />
      <Summary suggestion={suggestion} />
      {last && (
        <Text textStyle="sm" color="fg.muted">
          {adfInterpretation(last)}
        </Text>
      )}
      <Text textStyle="xs" color="fg.muted">
        Augmented Dickey-Fuller unit-root test with a constant; lags chosen by AIC. {ADF_DECISION_NOTE}
      </Text>
    </Stack>
  )
}
