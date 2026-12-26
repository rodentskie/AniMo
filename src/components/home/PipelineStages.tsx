"use client"

import { Box, Button, Container, Grid, Heading, Link as ChakraLink, Separator, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { useState } from "react"
import { LuArrowRight } from "react-icons/lu"
import { PIPELINE_SECTION_ID } from "@/lib/nav"

interface Stage {
  title: string
  description: string
}

const STAGES: Stage[] = [
  {
    title: "Historical Data Collection",
    description:
      "Yearly rice production in metric tons is recorded per location and irrigation status, either one entry at a time or by importing a CSV or Excel file.",
  },
  {
    title: "Data Preparation",
    description:
      "Each series is validated before modelling: values must be valid, and a series with missing years or fewer than about ten years of data is flagged instead of forecast.",
  },
  {
    title: "ADF Stationarity Test",
    description:
      "The Augmented Dickey-Fuller test checks whether the series has a unit root. A non-stationary series is differenced and tested again, which guides the d order of the model.",
  },
  {
    title: "ARIMA Model Configuration",
    description:
      "The p, d and q orders are chosen automatically by the lowest AICc, entered manually, or taken from the active model an administrator sets in Settings.",
  },
  {
    title: "Rice Production Estimation",
    description:
      "The ARIMA model is fitted to the selected series and forecasts production for the coming years, with a 95% confidence interval around each estimate.",
  },
  {
    title: "Model Evaluation",
    description:
      "The model is fitted on earlier years and tested on the most recent ones held out, then scored with MAE, RMSE and MAPE to show how close its estimates come.",
  },
  {
    title: "Outlook & Recommendation",
    description:
      "The average forecast is compared with the historical average to give a High, Moderate or Low outlook, together with a plain-language planting recommendation.",
  },
]

const padNumber = (value: number) => String(value).padStart(2, "0")

interface PipelineStagesProps {
  // Whether the user can open the Estimation page.
  canEstimate: boolean
}

export function PipelineStages({ canEstimate }: PipelineStagesProps) {
  const [selected, setSelected] = useState(0)
  const stage = STAGES[selected]

  return (
    <Box
      as="section"
      id={PIPELINE_SECTION_ID}
      tabIndex={-1}
      scrollMarginTop="16"
      outline="none"
      bg="bg.subtle"
      py={{ base: "14", md: "20" }}
      aria-labelledby="pipeline-title"
    >
      <Container maxW="7xl" px={{ base: "4", md: "8" }}>
        <Stack gap="2" mb="10" maxW="2xl">
          <Text textStyle="eyebrow">Analytical Pipeline</Text>
          <Heading as="h2" id="pipeline-title" textStyle="sectionTitle">
            How AniMo Works
          </Heading>
          <Text color="fg.muted">
            Seven stages take yearly production records to an estimate and a planting recommendation.
          </Text>
        </Stack>

        <Grid templateColumns={{ base: "1fr", lg: "3fr 2fr" }} gap="8" alignItems="start">
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
            {STAGES.map((item, index) => {
              const isSelected = index === selected
              return (
                <Button
                  key={item.title}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(index)}
                  variant="outline"
                  h="auto"
                  p="5"
                  rounded="xl"
                  justifyContent="start"
                  textAlign="start"
                  whiteSpace="normal"
                  bg={isSelected ? "brand.subtle" : "bg.surface"}
                  borderWidth={isSelected ? "2px" : "1px"}
                  borderColor={isSelected ? "brand.border" : "border.subtle"}
                  _hover={{ borderColor: "brand.border" }}
                >
                  <Stack gap="1" align="start">
                    <Text fontSize="xs" fontWeight="semibold" color="brand.fg">
                      Stage {padNumber(index + 1)}
                    </Text>
                    <Text fontFamily="heading" fontWeight="bold" color="fg.heading">
                      {item.title}
                    </Text>
                  </Stack>
                </Button>
              )
            })}
          </SimpleGrid>

          <Stack
            position={{ lg: "sticky" }}
            top={{ lg: "24" }}
            gap="4"
            p={{ base: "6", md: "8" }}
            rounded="2xl"
            bg="brand.900"
            borderWidth="1px"
            borderColor="brand.800"
            color="whiteAlpha.900"
            aria-live="polite"
          >
            <Text fontSize="sm" fontWeight="semibold" color="accent.300">
              Stage {padNumber(selected + 1)} of {padNumber(STAGES.length)}
            </Text>
            <Heading as="h3" fontSize="2xl" color="white">
              {stage.title}
            </Heading>
            <Text>{stage.description}</Text>
            <Separator borderColor="whiteAlpha.300" />
            <Text fontSize="sm" color="whiteAlpha.700">
              Click any stage on the left to inspect its role
            </Text>
            {canEstimate && (
              <ChakraLink asChild fontWeight="semibold" color="accent.300" _hover={{ color: "accent.200" }}>
                <NextLink href="/prediction">
                  Try in Estimation <LuArrowRight />
                </NextLink>
              </ChakraLink>
            )}
          </Stack>
        </Grid>
      </Container>
    </Box>
  )
}
