import type { ContentSectionData } from "@/types/content"

export const ABOUT_PAGE = {
  breadcrumb: "About AniMo",
  eyebrow: "Research Overview",
  title: "About AniMo",
  subtitle:
    "AniMo: An ARIMA (Autoregressive Integrated Moving Average) Time-Series Model for Estimating Rice Production Trends in the Philippines.",
}

export const ABOUT_SECTIONS: ContentSectionData[] = [
  {
    title: "About the Project",
    blocks: [
      {
        type: "paragraph",
        text: [
          "Rice is the primary staple crop of the Philippines, so reliable monitoring of past harvests and forward estimates of production are essential for agricultural planning. AniMo is a web-based analytics platform that brings time-series forecasting to agricultural offices, researchers and students through a simple, visual interface. Authorized users record historical rice production per location and irrigation status, explore trends through interactive charts, and estimate production for the coming years with an ARIMA model.",
        ],
      },
    ],
  },
  {
    title: "Research Objectives",
    blocks: [
      {
        type: "list",
        items: [
          {
            text: [
              "Organize and visualize historical annual rice production (in metric tons) for {locations}, separated by irrigation status.",
            ],
          },
          {
            requires: "adf",
            text: [
              "Test each production series for stationarity using the Augmented Dickey-Fuller (ADF) unit-root test and determine the differencing it needs.",
            ],
          },
          {
            text: [
              "Develop and fit ARIMA (p, d, q) models that estimate rice production several years ahead for irrigated",
              { text: " and non-irrigated", unless: "seriesOptions" },
              { text: ", non-irrigated and combined", requires: "seriesOptions" },
              " series.",
            ],
          },
          {
            text: [
              "Assess forecasting performance objectively through a chronological train/test split using MAE, RMSE and MAPE.",
            ],
          },
          { text: ["Translate the estimates into a plain-language production outlook and planting recommendation."] },
        ],
      },
    ],
  },
  {
    title: "Methodology",
    blocks: [
      { type: "paragraph", text: [{ text: "AniMo follows the Box-Jenkins approach to time-series modelling:", style: "em" }] },
      {
        type: "list",
        ordered: true,
        items: [
          {
            text: [
              { text: "Historical Data Preparation:", style: "strong" },
              " Records are ordered by year and checked for completeness (no missing years), non-negative values and a valid irrigation status. A series needs about ten years of data before it can be modelled.",
            ],
          },
          {
            requires: "adf",
            text: [
              { text: "Stationarity Testing:", style: "strong" },
              " The ADF regression tests for a unit root against MacKinnon critical values at the 1%, 5% and 10% levels. A non-stationary series is differenced and tested again.",
            ],
          },
          {
            text: [
              { text: "Model Selection and Fitting:", style: "strong" },
              {
                text: " The order (p, d, q) is chosen automatically (candidate models are compared and the one with the lowest corrected Akaike Information Criterion, AICc, is kept), entered manually, or taken from the administrator's active model.",
                requires: "paramModes",
              },
              { text: " The order (p, d, q) is taken from the administrator's active model.", unless: "paramModes" },
              " Coefficients are estimated by conditional sum of squares followed by maximum likelihood (CSS-MLE).",
            ],
          },
          {
            text: [
              { text: "Estimation:", style: "strong" },
              " The fitted model projects production for the selected number of future years, with a 95% interval computed from the forecast error variance (estimate ± 1.96 × √variance).",
            ],
          },
          {
            text: [
              { text: "Chronological Evaluation:", style: "strong" },
              " The most recent years are held out as a test set, and MAE, RMSE and MAPE measure how far the out-of-sample estimates are from actual production",
              {
                text: ", with residual plots showing where the model over- or under-estimates",
                requires: "residuals",
              },
              ".",
            ],
          },
          {
            text: [
              { text: "Production Outlook:", style: "strong" },
              " The average estimate is compared with the historical average. More than 5% above is a ",
              { text: "Favorable", style: "em" },
              " outlook, more than 5% below is ",
              { text: "Low", style: "em" },
              ", and anything in between is ",
              { text: "Moderate", style: "em" },
              ".",
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Scope and Limitations",
    blocks: [
      {
        type: "paragraph",
        text: [
          "AniMo covers the locations registered by its administrators, currently ",
          { text: "{locations}", style: "strong" },
          ". It analyses three core variables: Time (Year), Rice Production (Metric Tons) and Irrigation Status (Irrigated or Non-irrigated). Univariate ARIMA models project future values only from the past production series. They do not directly account for typhoons, El Niño droughts, pest outbreaks, changes in planted area or input costs. Estimates are statistical projections and should be read together with expert and local knowledge. The quality of every estimate depends on the completeness and accuracy of the records entered or imported.",
        ],
      },
    ],
  },
  {
    title: "Significance of the Study",
    blocks: [
      {
        type: "paragraph",
        text: [
          "By combining statistical rigor (",
          { text: "stationarity testing, ", requires: "adf" },
          "ARIMA parameter estimation and holdout error evaluation) with clear charts, plain-language interpretations and exportable reports, AniMo lowers the technical barrier to agricultural trend analysis. It helps local agricultural offices, researchers, students and planners discuss rice production with evidence rather than guesswork.",
        ],
      },
    ],
  },
]
