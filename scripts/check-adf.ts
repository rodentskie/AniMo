// Checks adfTest against statsmodels. Run with: npm run check:adf
// (`npx tsx --conditions=react-server scripts/check-adf.ts`: the condition lets `server-only` load outside Next.js.)
//
// Reference values: statsmodels 0.15.0,
//   adfuller(np.diff(x, d) if d else x, regression="c", autolag="AIC")

import { adfTest } from "@/lib/arima/adf";
import type { AdfCriticalValues } from "@/types/stationarity";

const TOLERANCE = 1e-3;

interface Reference {
  name: string;
  values: number[];
  d: number;
  statistic: number;
  pValue: number;
  usedLag: number;
  nobs: number;
  criticalValues: AdfCriticalValues;
}

// 20 years of rice production (MT) with a steady upward trend.
const TRENDING = [
  44573.62, 43237.04, 47129.43, 48615.49, 50307.25, 53442.69, 54425.34, 58237.01, 57184.7, 61061.36, 63834.92,
  64610.17, 65693.0, 67638.0, 70382.72, 73066.8, 74446.76, 73853.99, 76027.91, 79387.69,
];

// 20 years of rice production (MT) fluctuating around a fixed level.
const STATIONARY = [
  54375.32, 56672.86, 56162.93, 59858.16, 58589.87, 59154.64, 58681.02, 56305.17, 59338.69, 61531.15, 57908.07,
  59583.99, 57685.24, 60571.39, 59666.59, 60189.55, 58871.06, 62100.01, 57097.12, 57164.58,
];

const REFERENCES: Reference[] = [
  {
    name: "trending, d = 0",
    values: TRENDING,
    d: 0,
    statistic: -1.7799643297,
    pValue: 0.3904532316,
    usedLag: 8,
    nobs: 11,
    criticalValues: { "1%": -4.2232382795, "5%": -3.1893689256, "10%": -2.7298394215 },
  },
  {
    name: "trending, d = 1",
    values: TRENDING,
    d: 1,
    statistic: -0.4328031242,
    pValue: 0.9044760854,
    usedLag: 6,
    nobs: 12,
    criticalValues: { "1%": -4.1378292824, "5%": -3.1549724074, "10%": -2.7144769444 },
  },
  {
    name: "stationary, d = 0",
    values: STATIONARY,
    d: 0,
    statistic: -2.9843029516,
    pValue: 0.036386538,
    usedLag: 1,
    nobs: 18,
    criticalValues: { "1%": -3.8590732853, "5%": -3.0420456927, "10%": -2.6609064198 },
  },
];

function compare(label: string, actual: number, expected: number, tolerance = TOLERANCE): string | null {
  return Math.abs(actual - expected) <= tolerance ? null : `${label}: got ${actual}, expected ${expected}`;
}

function check(reference: Reference): string[] {
  const result = adfTest(reference.values, reference.d);
  const levels = Object.keys(reference.criticalValues) as (keyof AdfCriticalValues)[];
  return [
    compare("statistic", result.statistic, reference.statistic),
    compare("p-value", result.pValue, reference.pValue),
    compare("used lag", result.usedLag, reference.usedLag, 0),
    compare("nobs", result.nobs, reference.nobs, 0),
    ...levels.map((level) => compare(`critical ${level}`, result.criticalValues[level], reference.criticalValues[level])),
  ].filter((message): message is string => message !== null);
}

let failed = 0;
for (const reference of REFERENCES) {
  const failures = check(reference);
  if (failures.length === 0) {
    console.log(`PASS ${reference.name}`);
    continue;
  }
  failed++;
  console.log(`FAIL ${reference.name}`);
  for (const failure of failures) console.log(`  ${failure}`);
}

console.log(failed === 0 ? `All ${REFERENCES.length} checks passed.` : `${failed} of ${REFERENCES.length} checks failed.`);
process.exitCode = failed === 0 ? 0 : 1;
