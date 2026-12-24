// Pure series checks, shared by the server (actions, pages) and the Estimation setup card.

export const MIN_YEARS = 10;

// The years of a series. `incompleteYears` are years where a combined total would be partial
// because one irrigation status has no record; they count as missing.
export interface SeriesYears {
  years: number[];
  incompleteYears?: number[];
}

// A selected historical range; an omitted end means the edge of the data.
export interface YearSelection {
  from?: number;
  to?: number;
}

export interface DataRange {
  first: number;
  last: number;
}

export type SeriesValidation = { ok: true } | { ok: false; reason: string };

export const inSelection = (year: number, { from, to }: YearSelection) =>
  (from === undefined || year >= from) && (to === undefined || year <= to);

export function selectYears(series: SeriesYears, selection: YearSelection): Required<SeriesYears> {
  return {
    years: series.years.filter((year) => inSelection(year, selection)),
    incompleteYears: (series.incompleteYears ?? []).filter((year) => inSelection(year, selection)),
  };
}

// First and last year with any data, complete or not; null for an empty series.
export function getDataRange(series: SeriesYears): DataRange | null {
  const all = [...series.years, ...(series.incompleteYears ?? [])];
  if (all.length === 0) return null;
  return { first: Math.min(...all), last: Math.max(...all) };
}

// Null when the selection is inside the data range, otherwise a user-facing reason.
export function checkSelection(selection: YearSelection, range: DataRange | null): string | null {
  if (!range) return "No production data for this series";
  const outside = [selection.from, selection.to].some(
    (year) => year !== undefined && (year < range.first || year > range.last),
  );
  return outside ? `Choose years between ${range.first} and ${range.last}` : null;
}

// Null when the selected years are inside the data and can be modelled, otherwise a user-facing reason.
// `series` is the series already narrowed to the selection.
export function checkSeriesSelection(
  selection: YearSelection,
  range: DataRange | null,
  series: SeriesYears,
  minYears = MIN_YEARS,
): string | null {
  const rangeError = checkSelection(selection, range);
  if (rangeError) return rangeError;
  const validation = validateSeries(series, minYears);
  return validation.ok ? null : validation.reason;
}

export function validateSeries(series: SeriesYears, minYears = MIN_YEARS): SeriesValidation {
  const { years } = series;
  const incomplete = series.incompleteYears ?? [];

  if (incomplete.length > 0) {
    return {
      ok: false,
      reason: `Missing years for the combined total (both irrigation statuses are needed): ${incomplete.join(", ")}`,
    };
  }

  if (years.length < minYears) {
    return { ok: false, reason: `At least ${minYears} years of data are needed` };
  }

  const present = new Set(years);
  const missing: number[] = [];
  for (let year = years[0]; year <= years[years.length - 1]; year++) {
    if (!present.has(year)) missing.push(year);
  }

  if (missing.length > 0) {
    return { ok: false, reason: `Missing data for ${missing.join(", ")}` };
  }

  return { ok: true };
}
