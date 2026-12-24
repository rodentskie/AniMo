import "server-only";
import type ARIMAModule from "arima";
import type { ModelOrder } from "@/types/model";

// The `arima` JS API only offers train, predict and destroy, but with `verbose: true` the WASM
// library prints a fit summary during train(). Its format isn't a documented API, so `arima` is
// pinned in package.json and `npm run check:arima-summary` checks that every field still parses.
//
// The Emscripten module binds `console.log` once, when `arima` is first loaded, so replacing
// `console.log` around train() would not catch anything. Instead, `arima` is loaded while
// `console.log` is a dispatcher: during train() it collects the lines, otherwise it forwards to
// whatever `console.log` is at that moment. `console.log` itself is restored right after loading.
//
// Next.js can evaluate this file more than once (one copy per bundle layer), while Node loads `arima`
// only once. So the collector lives on globalThis: whichever copy loaded `arima` first owns the
// dispatcher, and every copy collects through it.

export type ArimaOrder = ModelOrder;
type ArimaModel = InstanceType<typeof ARIMAModule>;

export interface FitSummary {
  ar: number[];
  ma: number[];
  mean: number;
  sigma2: number;
  logLik: number;
  aic: number;
}

export interface ArimaFit {
  model: ArimaModel;
  summary: FitSummary | null;
}

interface Capture {
  collect: ((line: string) => void) | null;
}

const CAPTURE_KEY = Symbol.for("animo.arima.capture");
const globalCapture = globalThis as typeof globalThis & { [CAPTURE_KEY]?: Capture };
const capture = (globalCapture[CAPTURE_KEY] ??= { collect: null });

function dispatch(...args: unknown[]) {
  if (capture.collect) capture.collect(args.map(String).join(" "));
  else if (console.log !== dispatch) console.log(...args);
}

function loadArima(): typeof ARIMAModule {
  const original = console.log;
  console.log = dispatch;
  try {
    // Loaded here, not with `import`, so that it binds the dispatcher (see above).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("arima");
  } finally {
    console.log = original;
  }
}

const ARIMA = loadArima();

const NUMBER = String.raw`(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)`;
const AR_LINE = new RegExp(String.raw`^AR(\d+)\s+${NUMBER}(?:\s|$)`, "i");
const MA_LINE = new RegExp(String.raw`^MA(\d+)\s+${NUMBER}(?:\s|$)`, "i");
const MEAN_LINE = new RegExp(String.raw`^MEAN\s+${NUMBER}(?:\s|$)`, "i");
const SIGMA2_LINE = new RegExp(String.raw`^SIGMA\^2\s+${NUMBER}(?:\s|$)`, "i");
const LOGLIK_LINE = new RegExp(String.raw`^Log Likelihood : ${NUMBER}(?:\s|$)`, "i");
const AIC_LINE = new RegExp(String.raw`^AIC criterion : ${NUMBER}(?:\s|$)`, "i");

function matchNumber(lines: string[], pattern: RegExp): number | null {
  for (const line of lines) {
    const match = pattern.exec(line);
    if (match) return Number(match[match.length - 1]);
  }
  return null;
}

// Lag-ordered coefficients (AR1, AR2, …); null unless exactly lags 1..order are present.
function matchCoefficients(lines: string[], pattern: RegExp, order: number): number[] | null {
  const byLag = new Map<number, number>();
  for (const line of lines) {
    const match = pattern.exec(line);
    if (match) byLag.set(Number(match[1]), Number(match[2]));
  }
  if (byLag.size !== order) return null;
  const values: number[] = [];
  for (let lag = 1; lag <= order; lag++) {
    const value = byLag.get(lag);
    if (value === undefined) return null;
    values.push(value);
  }
  return values;
}

// Null when any field is missing or not finite. Standard errors are printed as -nan, so they're ignored.
export function parseFitSummary(output: string[], order: ArimaOrder): FitSummary | null {
  const lines = output.map((line) => line.trim());
  const ar = matchCoefficients(lines, AR_LINE, order.p);
  const ma = matchCoefficients(lines, MA_LINE, order.q);
  const mean = matchNumber(lines, MEAN_LINE);
  const sigma2 = matchNumber(lines, SIGMA2_LINE);
  const logLik = matchNumber(lines, LOGLIK_LINE);
  const aic = matchNumber(lines, AIC_LINE);
  if (!ar || !ma || mean === null || sigma2 === null || logLik === null || aic === null) return null;

  const numbers = [...ar, ...ma, mean, sigma2, logLik, aic];
  return numbers.every(Number.isFinite) ? { ar, ma, mean, sigma2, logLik, aic } : null;
}

let warned = false;

function warnOnce(order: ArimaOrder) {
  if (warned) return;
  warned = true;
  console.warn(
    `Could not read the ARIMA(${order.p},${order.d},${order.q}) fit summary; fitted coefficients are unavailable.`,
  );
}

// Trains a model on the values. The caller owns the model and must destroy() it.
export function fitArima(values: number[], order: ArimaOrder): ArimaFit {
  const model = new ARIMA({ ...order, verbose: true });
  const lines: string[] = [];
  capture.collect = (line) => lines.push(line);
  try {
    model.train(values);
  } catch (error) {
    model.destroy();
    throw error;
  } finally {
    capture.collect = null;
  }

  const summary = parseFitSummary(lines, order);
  if (!summary) warnOnce(order);
  return { model, summary };
}
