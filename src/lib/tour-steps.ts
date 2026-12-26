export interface TourStep {
  route: string
  // data-tour id of the element to highlight.
  target?: string
  title: string
  body: string
  // IAM action the step's page or section needs; the step is skipped without it.
  permission?: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    route: "/",
    title: "Welcome to AniMo",
    body: "AniMo uses the ARIMA time-series model to analyse historical rice production and estimate future trends.",
  },
  {
    route: "/",
    target: "nav-dashboard",
    title: "Explore the Dashboard",
    body: "Review summary statistics (latest output, totals, annual averages) and comparison charts.",
    permission: "dashboard:Read",
  },
  {
    route: "/",
    target: "home-locations",
    title: "Select a Location",
    body: "Click a location card to inspect its production profile.",
    permission: "dataset:Read",
  },
  {
    route: "/",
    target: "nav-data",
    title: "Understand the Rice Production Data",
    body: "Each record has a Year, Location, Production in Metric Tons (MT) and Irrigation Status.",
    permission: "dataset:Read",
  },
  {
    route: "/data",
    target: "data-header",
    title: "Input or Select Data",
    body: "Filter and inspect records. Users with permission can add entries or import CSV and Excel files.",
    permission: "dataset:Read",
  },
  {
    route: "/prediction",
    target: "estimation-setup",
    title: "Generate an Estimation",
    body: "Choose a location, irrigation status and years, check the ADF stationarity test, then run ARIMA with Automatic, Manual or active-model parameters.",
    permission: "prediction:Read",
  },
  {
    route: "/prediction",
    target: "estimation-results",
    title: "Understand the Results",
    body: "Review the forecast chart, 95% interval, estimates table, outlook and planting recommendation.",
    permission: "prediction:Read",
  },
  {
    route: "/visualizations",
    target: "viz-filters",
    title: "Explore Data Visualizations",
    body: "Hover for exact values, drag the zoom slider, switch chart types and export PNG or CSV.",
    permission: "dashboard:Read",
  },
  {
    route: "/reports",
    target: "report-header",
    title: "Export Results",
    body: "Download the full report as PDF, print it, or export the figures as CSV.",
    permission: "prediction:Read",
  },
  {
    route: "/",
    title: "Tutorial Complete",
    body: "You're ready to explore AniMo! Start analysing rice production trends.",
  },
]

export const TOUR_PERMISSIONS: string[] = [
  ...new Set(TOUR_STEPS.flatMap((step) => (step.permission ? [step.permission] : []))),
]

export function visibleTourSteps(permissions: string[]): TourStep[] {
  return TOUR_STEPS.filter((step) => !step.permission || permissions.includes(step.permission))
}
