import { Text } from "@chakra-ui/react"
import { Fragment } from "react"
import { FITTED_UNAVAILABLE, fittedLineItems } from "@/lib/fitted-params"
import type { ModelOrder } from "@/types/model"
import type { FittedParameters } from "@/types/prediction"

interface FittedParametersLineProps {
  order: ModelOrder
  fit: FittedParameters
}

const SEPARATOR = " · "

// "Fitted Parameters: Constant = … · AR = […] · MA = […] · σ² = … · Log-likelihood = … · AIC = … · AICc = …"
export function FittedParametersLine({ order, fit }: FittedParametersLineProps) {
  const items = fittedLineItems(order, fit)
  const fromCandidates =
    fit.selection === "AUTO_AICC" && fit.candidatesTried !== null
      ? `${SEPARATOR}selected from ${fit.candidatesTried} candidates`
      : ""

  return (
    <Text textStyle="sm" color="fg.muted">
      <Text as="strong" color="fg" fontWeight="semibold">
        Fitted Parameters:
      </Text>{" "}
      {items.length === 0
        ? FITTED_UNAVAILABLE
        : items.map((item, index) => (
            <Fragment key={item.label}>
              {index > 0 && SEPARATOR}
              {item.label} ={" "}
              <Text as="span" fontFamily="mono" color="fg">
                {item.value}
              </Text>
            </Fragment>
          ))}
      {fromCandidates}
    </Text>
  )
}
