// Checks that the `arima` fit summary still parses. Run with: npm run check:arima-summary
// (`npx tsx --conditions=react-server scripts/check-arima-summary.ts`: the condition lets `server-only` load outside Next.js.)
//
// The summary is printed by the WASM library and isn't a documented API, so run this after changing the
// pinned `arima` version.

import { fitArima, parseFitSummary, type ArimaOrder } from "@/lib/arima/fit";
import { parameterCount, selectOrder } from "@/lib/arima/select";

// The library prints AIC to 6 significant digits.
const AIC_TOLERANCE = 0.01;
const AUTO_TIME_LIMIT_MS = 2000;

// 25 years of rice production (MT) with an upward trend.
const SERIES = [
  44573.62, 43237.04, 47129.43, 48615.49, 50307.25, 53442.69, 54425.34, 58237.01, 57184.7, 61061.36, 63834.92,
  64610.17, 65693.0, 67638.0, 70382.72, 73066.8, 74446.76, 73853.99, 76027.91, 79387.69, 80112.4, 82904.15,
  84371.66, 83950.02, 87210.33,
];

const ORDERS: ArimaOrder[] = [
  { p: 1, d: 0, q: 1 },
  { p: 0, d: 1, q: 2 },
  { p: 2, d: 1, q: 0 },
  { p: 0, d: 1, q: 0 },
  { p: 2, d: 2, q: 1 },
];

// The result of `run`, and everything written to stdout while it ran.
function captureStdout<T>(run: () => T): { result: T; printed: string } {
  const write = process.stdout.write;
  let output = "";
  process.stdout.write = ((chunk: string | Uint8Array) => {
    output += String(chunk);
    return true;
  }) as typeof process.stdout.write;
  try {
    return { result: run(), printed: output };
  } finally {
    process.stdout.write = write;
  }
}

function checkOrder(order: ArimaOrder): string[] {
  const { result: summary, printed } = captureStdout(() => {
    const fit = fitArima(SERIES, order);
    fit.model.destroy();
    return fit.summary;
  });

  const failures: string[] = [];
  if (printed.trim() !== "") failures.push(`summary leaked to stdout: ${JSON.stringify(printed.slice(0, 80))}`);
  if (!summary) return [...failures, "summary did not parse"];

  const { ar, ma, logLik, aic } = summary;
  if (ar.length !== order.p) failures.push(`expected ${order.p} AR coefficients, got ${ar.length}`);
  if (ma.length !== order.q) failures.push(`expected ${order.q} MA coefficients, got ${ma.length}`);
  const expectedAic = -2 * logLik + 2 * parameterCount(order);
  if (Math.abs(aic - expectedAic) > AIC_TOLERANCE) {
    failures.push(`AIC ${aic} ≠ −2·logL + 2k = ${expectedAic.toFixed(3)} (parameter count changed?)`);
  }
  return failures;
}

function checkUnparseable(): string[] {
  const order = { p: 1, d: 0, q: 1 };
  const garbage = ["AR1              nan", "MEAN  0", "SIGMA^2  1", "Log Likelihood : -1", "AIC criterion : 6"];
  return parseFitSummary(garbage, order) === null ? [] : ["a summary without finite coefficients parsed"];
}

function checkAutomatic(): string[] {
  const started = performance.now();
  const selection = selectOrder(SERIES);
  const elapsed = performance.now() - started;
  const { p, d, q } = selection.order;
  console.log(
    `  selected ARIMA(${p},${d},${q}), AICc ${selection.aicc.toFixed(2)}, ` +
      `${selection.candidatesTried} candidates, ${elapsed.toFixed(0)} ms`,
  );
  const failures: string[] = [];
  if (elapsed > AUTO_TIME_LIMIT_MS) failures.push(`took ${elapsed.toFixed(0)} ms (limit ${AUTO_TIME_LIMIT_MS} ms)`);
  if (!selection.summary) failures.push("selected model's summary did not parse");
  return failures;
}

const CHECKS: { name: string; run: () => string[] }[] = [
  ...ORDERS.map((order) => ({ name: `ARIMA(${order.p},${order.d},${order.q})`, run: () => checkOrder(order) })),
  { name: "unparseable summary", run: checkUnparseable },
  { name: "automatic (AICc) selection", run: checkAutomatic },
];

let failed = 0;
for (const check of CHECKS) {
  const failures = check.run();
  if (failures.length === 0) {
    console.log(`PASS ${check.name}`);
    continue;
  }
  failed++;
  console.log(`FAIL ${check.name}`);
  for (const failure of failures) console.log(`  ${failure}`);
}

console.log(failed === 0 ? `All ${CHECKS.length} checks passed.` : `${failed} of ${CHECKS.length} checks failed.`);
process.exitCode = failed === 0 ? 0 : 1;
