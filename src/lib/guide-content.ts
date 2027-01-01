import type { FeatureGated } from "@/lib/features"
import type { RichText } from "@/types/content"

export interface GuideCardContent extends FeatureGated {
  title: string
  text: RichText
}

export interface FaqContent extends FeatureGated {
  question: string
  answer: RichText
}

export const GUIDE_PAGE = {
  breadcrumb: "User Guide & Help Center",
  title: "User Guide & Help Center",
  subtitle: "Search step-by-step instructions, term explanations, and frequently asked questions.",
  replayTutorial: "Replay 10-Step Tutorial",
  searchPlaceholder: "Search tutorials, ARIMA parameters, ADF test, dataset import, reports…",
  searchLabel: "Search the user guide",
  noResults: "No results",
  noResultsHint: "Try a different word, such as “ARIMA”, “import” or “MAPE”.",
  stepsTitle: "Step-by-Step Documentation",
  stepLabel: "Guide",
  faqTitle: "Frequently Asked Questions",
  termsTitle: "Definition of Terms",
  termsDescription: "Look up the meaning of ARIMA, MAE, RMSE, MAPE, production outlook and other key terms.",
  termsLink: "Open Definition of Terms",
}

const strong = (text: string) => ({ text, style: "strong" as const })

export const GUIDE_CARDS: GuideCardContent[] = [
  {
    title: "Getting Started with AniMo",
    text: [
      "Sign in with the account your administrator created. The Home page summarizes each study location. Click a card to see its latest output",
      { text: ", or press ", requires: "tour" },
      { text: "Get Started", style: "strong", requires: "tour" },
      { text: " to take the 10-step guided tour", requires: "tour" },
      ".",
    ],
  },
  {
    title: "How to Navigate the Dashboard",
    text: [
      "Open ",
      strong("Dashboard"),
      " from the top bar. Choose a location, start year, end year and irrigation status, then click ",
      strong("Apply Filters"),
      " to recalculate the six summary cards and the charts.",
    ],
  },
  {
    title: "How to Select a Location",
    text: [
      "Pick a location from the cards",
      { text: " (or the map)", requires: "map" },
      " on the Home page, the Dashboard filters, or the Location field on the Data, Estimation, Evaluation and Report pages.",
    ],
  },
  {
    title: "How to View Historical Data",
    text: [
      "Open ",
      strong("Data"),
      ". Search by location or year, filter by irrigation status, sort by year or production, and change the rows per page. Download the filtered table as CSV",
      { text: " or Excel", requires: "excel" },
      ".",
    ],
  },
  {
    title: "How to Import Datasets (CSV / Excel)",
    text: [
      "Users with import permission click ",
      { text: "Import Dataset", style: "strong", requires: "excel" },
      { text: "Import CSV", style: "strong", unless: "excel" },
      " on the Data page and choose a CSV",
      { text: " or Excel (.xlsx)", requires: "excel" },
      " file of up to 2 MB. Required columns: ",
      { text: "province", style: "code" },
      ", ",
      { text: "year", style: "code" },
      ", ",
      { text: "irrigation", style: "code" },
      ", ",
      { text: "production", style: "code" },
      "; optional: ",
      { text: "municipality", style: "code" },
      ", ",
      { text: "barangay", style: "code" },
      ". Every row is checked, errors are listed by row number, and existing years are updated.",
    ],
  },
  {
    title: "How to Configure ARIMA (p, d, q)",
    requires: "paramModes",
    text: [
      "On the Estimation page choose ",
      strong("Automatic (AICc)"),
      " to let AniMo pick the order, ",
      strong("Manual"),
      " to enter p (autoregressive), d (differencing) and q (moving average) yourself, or ",
      strong("Active model"),
      " to use the order an administrator set in Settings → Models.",
    ],
  },
  {
    title: "How to Interpret ADF Stationarity Results",
    requires: "adf",
    text: [
      "Click ",
      strong("Test Stationarity (ADF)"),
      ". The series is stationary when the ADF statistic is more negative than the 5% critical value (p < 0.05). If it isn't, click ",
      strong("Apply Differencing & Retest"),
      "; the number of differences needed is the model's ",
      { text: "d", style: "em" },
      ".",
    ],
  },
  {
    title: "How to Run an Estimation",
    text: [
      "Select the location",
      {
        text: ", irrigation status (Irrigated, Non-irrigated or Combined), historical years and horizon (1–15 years)",
        requires: "seriesOptions",
      },
      { text: " and irrigation status (Irrigated or Non-irrigated)", unless: "seriesOptions" },
      ", then click ",
      strong("Run Estimation"),
      ". The chart, table, outlook and recommendation show the new results.",
    ],
  },
  {
    title: "How to Understand MAE, RMSE and MAPE",
    text: [
      "MAE is the average absolute error in metric tons. RMSE is also in metric tons but penalizes large misses more. MAPE is the average error as a percentage of actual production. Lower is better for all three; they are measured on the most recent years, which are held out from fitting.",
    ],
  },
  {
    title: "How to Read Interactive Charts",
    text: [
      "Hover over a point or bar for exact values, drag the slider under trend charts to zoom into specific years, switch between Line and Area, and download Visualizations and Dashboard charts as PNG or their data as CSV.",
    ],
  },
  {
    title: "How to Generate and Download Reports",
    text: [
      "After running an estimation, open ",
      strong("Analysis & Guide → Report Generator"),
      ", choose the location and series, then ",
      { text: "Download as PDF", style: "strong", requires: "pdf" },
      { text: ", ", requires: "pdf" },
      strong("Export as CSV"),
      " or ",
      strong("Print Report"),
      ".",
    ],
  },
  {
    title: "How to Use the AniMo Assistant",
    requires: "chat",
    text: [
      "Click ",
      strong("Ask AniMo"),
      " at the bottom right to ask about using AniMo, ARIMA, the error metrics or rice production estimates, in English or Filipino. If your role can view all the data, it can also look up saved locations, production records, estimations, accuracy results and feedback ratings. It can't see accounts, messages or uploaded files, change anything or run estimations, and it doesn't answer other topics. Each user has a limited number of messages per day, which resets at midnight Philippine time. AI answers can be wrong, so check important results on the page itself.",
    ],
  },
]

export const FAQS: FaqContent[] = [
  {
    question: "Do I need an account to use AniMo?",
    answer: [
      "Yes. Every page requires signing in. Accounts are created by an administrator; there is no self-registration.",
    ],
  },
  {
    question: "Where does the production data come from?",
    answer: [
      "From records entered or imported by authorized users of this deployment. AniMo doesn't download data automatically. The team that imports the data is responsible for its source, for example official Philippine Statistics Authority (PSA) releases.",
    ],
  },
  {
    question: "Why can't I run an estimation for a location?",
    answer: [
      "A series needs about ten consecutive years with no missing year.",
      { text: " For the Combined series, both irrigation statuses must be present in every year.", requires: "seriesOptions" },
      " The page tells you which years are missing.",
    ],
  },
  {
    question: "Why do estimates change when I run the model again?",
    answer: [
      "Results depend on the data",
      { text: ", the selected years and horizon", requires: "seriesOptions" },
      { text: ", and the parameter mode", requires: "paramModes" },
      ". Adding or correcting records, or choosing a different (p, d, q), changes the fitted model. Every run is saved, and the latest one is shown.",
    ],
  },
  {
    question: "What does the 95% interval mean?",
    answer: [
      "It's the range where production is expected to fall with about 95% probability if the past pattern continues. A wider band means less certainty, and the band usually widens for later years.",
    ],
  },
  {
    question: "What do Favorable, Moderate and Low mean?",
    answer: [
      "They compare the average estimate with the historical average: more than 5% above is Favorable, more than 5% below is Low, and anything in between is Moderate.",
    ],
  },
  {
    question: "Does AniMo account for typhoons, drought or pests?",
    answer: ["Not directly. ARIMA uses only past production, so sudden events show up only after they appear in the data."],
  },
  {
    question: "Why can't I see some buttons or pages?",
    answer: [
      "Access depends on your role (Admin, Analyst or Viewer). Ask an administrator if you need more access.",
    ],
  },
  {
    question: "How do I ask a question or report a problem?",
    requires: "contact",
    answer: [
      "Use ",
      strong("Analysis & Guide → Contact Us"),
      ". Administrators read the messages in Settings → Messages.",
    ],
  },
]
