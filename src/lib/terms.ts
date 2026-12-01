import type { IconType } from "react-icons"
import {
  LuBot,
  LuCalendarClock,
  LuChartColumnIncreasing,
  LuChartLine,
  LuCloudSunRain,
  LuDroplets,
  LuGauge,
  LuHistory,
  LuMapPin,
  LuPercent,
  LuSearch,
  LuSigma,
  LuSprout,
  LuSquareRadical,
  LuSun,
  LuTarget,
  LuTrendingUp,
  LuWheat,
} from "react-icons/lu"

export interface Term {
  term: string
  definition: string
  icon: IconType
}

export const TERMS: Term[] = [
  {
    term: "Rice Production",
    definition: "The total amount of rice produced/harvested from a specific area (MT).",
    icon: LuWheat,
  },
  {
    term: "Prediction",
    definition: "The process of estimating future rice production using data and models like ARIMA.",
    icon: LuTrendingUp,
  },
  {
    term: "ARIMA",
    definition: "A time series forecasting model that uses past data to predict future values.",
    icon: LuChartLine,
  },
  {
    term: "Evaluation",
    definition: "The process of checking how accurate the model's predictions are.",
    icon: LuSearch,
  },
  {
    term: "Time Series Data",
    definition: "Data collected over time, such as yearly or seasonal rice production records.",
    icon: LuCalendarClock,
  },
  {
    term: "Accuracy",
    definition: "A measure of how close the prediction is to the actual value.",
    icon: LuPercent,
  },
  {
    term: "Rice Yield",
    definition: "The amount of rice produced per hectare of land.",
    icon: LuSprout,
  },
  {
    term: "Climate Factors",
    definition: "Weather conditions like rainfall, temperature and drought that can affect rice production.",
    icon: LuCloudSunRain,
  },
  {
    term: "Region",
    definition: "A specific location or area, such as Ladol, Alabel.",
    icon: LuMapPin,
  },
  {
    term: "Trend",
    definition: "The general direction of change in rice production over time.",
    icon: LuChartColumnIncreasing,
  },
  {
    term: "AniMo",
    definition: "A web platform for estimating rice production using ARIMA.",
    icon: LuBot,
  },
  {
    term: "Historical Data",
    definition: "Past rice production records.",
    icon: LuHistory,
  },
  {
    term: "Irrigated",
    definition: "Rice grown with water from irrigation systems.",
    icon: LuDroplets,
  },
  {
    term: "Non-Irrigated",
    definition: "Rice grown without irrigation.",
    icon: LuSun,
  },
  {
    term: "Production Outlook",
    definition: "The expected level of rice production (High, Moderate, or Low).",
    icon: LuGauge,
  },
  {
    term: "MAE",
    definition: "Average absolute error.",
    icon: LuTarget,
  },
  {
    term: "RMSE",
    definition: "Square root of the average squared error.",
    icon: LuSquareRadical,
  },
  {
    term: "MAPE",
    definition: "Average percentage error.",
    icon: LuSigma,
  },
]
