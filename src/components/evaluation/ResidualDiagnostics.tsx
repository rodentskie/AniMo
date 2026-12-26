import { Card, Grid, Heading, Stack, Text } from "@chakra-ui/react"
import type { ReactNode } from "react"
import { EvaluationTable } from "@/components/evaluation/EvaluationTable"
import { HoldoutChart, ResidualChart } from "@/components/evaluation/ResidualChart"
import { formatMt } from "@/lib/chart-format"
import { summarizeResiduals } from "@/lib/residuals"
import type { EvaluationPointRow } from "@/types/evaluation"

interface ResidualDiagnosticsProps {
  points: EvaluationPointRow[]
}

function ChartBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="3" minW="0">
      <Heading as="h3" size="sm" color="fg.heading">
        {title}
      </Heading>
      {children}
    </Stack>
  )
}

function Strong({ children }: { children: ReactNode }) {
  return (
    <Text as="strong" color="fg" fontWeight="semibold">
      {children}
    </Text>
  )
}

// Shared with the report.
export function ResidualSummary({ points }: ResidualDiagnosticsProps) {
  const summary = summarizeResiduals(points)
  if (!summary) return null
  const { meanResidual, largest } = summary

  return (
    <Text textStyle="sm" color="fg.muted">
      {meanResidual === 0 ? (
        <>On average the model neither under- nor over-estimates</>
      ) : (
        <>
          On average the model <Strong>{meanResidual > 0 ? "under-estimates" : "over-estimates"}</Strong> by{" "}
          <Strong>{formatMt(Math.abs(meanResidual))}</Strong>
        </>
      )}{" "}
      over the last {points.length} years. The largest absolute error is{" "}
      <Strong>{formatMt(Math.abs(largest.residual))}</Strong>, in {largest.year}.
    </Text>
  )
}

export function ResidualDiagnostics({ points }: ResidualDiagnosticsProps) {
  return (
    <Card.Root minW="0">
      <Card.Header>
        <Card.Title>Residual Diagnostics</Card.Title>
        <Card.Description>Residual = actual − predicted, for each held-out year.</Card.Description>
      </Card.Header>
      <Card.Body>
        {points.length === 0 ? (
          <Text color="fg.muted">Re-run the evaluation to see residual diagnostics.</Text>
        ) : (
          <Stack gap="6">
            <Grid templateColumns={{ base: "minmax(0, 1fr)", xl: "repeat(2, minmax(0, 1fr))" }} gap="6">
              <ChartBlock title="Actual vs Predicted (holdout)">
                <HoldoutChart points={points} />
              </ChartBlock>
              <ChartBlock title="Residuals by Year">
                <ResidualChart points={points} />
              </ChartBlock>
            </Grid>
            <ResidualSummary points={points} />
            <EvaluationTable points={points} />
          </Stack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
