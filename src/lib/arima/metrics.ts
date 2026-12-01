import "server-only";

function assertSameLength(actual: number[], predicted: number[]) {
  if (actual.length === 0 || actual.length !== predicted.length) {
    throw new Error("actual and predicted must be non-empty and the same length");
  }
}

export function mae(actual: number[], predicted: number[]): number {
  assertSameLength(actual, predicted);
  const sum = actual.reduce((acc, a, i) => acc + Math.abs(a - predicted[i]), 0);
  return sum / actual.length;
}

export function rmse(actual: number[], predicted: number[]): number {
  assertSameLength(actual, predicted);
  const sum = actual.reduce((acc, a, i) => acc + (a - predicted[i]) ** 2, 0);
  return Math.sqrt(sum / actual.length);
}

export function mape(actual: number[], predicted: number[]): number {
  assertSameLength(actual, predicted);
  let sum = 0;
  let count = 0;
  actual.forEach((a, i) => {
    if (a === 0) return;
    sum += Math.abs((a - predicted[i]) / a);
    count++;
  });
  return count === 0 ? 0 : (sum / count) * 100;
}
