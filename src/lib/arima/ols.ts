// Ordinary least squares on a small dense design matrix, solved through the normal equations.
// Columns are scaled to unit RMS before solving so production levels (~1e5 MT) and differences
// stay well-conditioned; coefficients and standard errors are scaled back afterwards.

export class OlsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OlsError";
  }
}

export interface OlsFit {
  coefficients: number[];
  standardErrors: number[];
  ssr: number; // sum of squared residuals
  nobs: number;
  k: number; // number of regressors
}

const PIVOT_EPSILON = 1e-12;

const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i], 0);

// Inverts a symmetric positive-definite matrix with Gauss-Jordan elimination and partial pivoting.
function invert(matrix: number[][]): number[][] {
  const n = matrix.length;
  const a = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? 1 : 0))]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < PIVOT_EPSILON) throw new OlsError("Singular design matrix");
    const swap = a[col];
    a[col] = a[pivot];
    a[pivot] = swap;

    const scale = a[col][col];
    for (let j = 0; j < 2 * n; j++) a[col][j] /= scale;
    for (let row = 0; row < n; row++) {
      const factor = a[row][col];
      if (row === col || factor === 0) continue;
      for (let j = 0; j < 2 * n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map((row) => row.slice(n));
}

// `x` is row-major: one row per observation, one column per regressor.
export function ols(x: number[][], y: number[]): OlsFit {
  const nobs = y.length;
  const k = x[0]?.length ?? 0;
  if (nobs === 0 || k === 0 || x.length !== nobs) throw new OlsError("Empty or mismatched regression");
  if (nobs <= k) throw new OlsError("Not enough observations for the regressors");

  const columns = Array.from({ length: k }, (_, j) => x.map((row) => row[j]));
  const scales = columns.map((column) => Math.sqrt(dot(column, column) / nobs) || 1);
  const scaled = columns.map((column, j) => column.map((value) => value / scales[j]));

  const inverse = invert(scaled.map((a) => scaled.map((b) => dot(a, b))));
  const xty = scaled.map((column) => dot(column, y));
  const beta = inverse.map((row) => dot(row, xty));

  const residuals = y.map((value, i) => value - scaled.reduce((sum, column, j) => sum + column[i] * beta[j], 0));
  const ssr = dot(residuals, residuals);
  const sigma2 = ssr / (nobs - k);

  return {
    coefficients: beta.map((value, j) => value / scales[j]),
    standardErrors: inverse.map((row, j) => Math.sqrt(sigma2 * row[j]) / scales[j]),
    ssr,
    nobs,
    k,
  };
}
