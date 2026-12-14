export type ProcessingPeriod = {
  year: number;
  /** Calendar month 1–12 */
  month: number;
};

/**
 * Previous calendar month relative to `date` (defaults to now).
 * January → December of the previous year.
 */
export function previousPeriod(date: Date = new Date()): ProcessingPeriod {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1–12
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

/**
 * Descending year options for Año selectors (dashboard, anexo period, etc.).
 *
 * Always includes the current calendar year and the next year (so January of
 * the coming year can be chosen while still in the previous calendar year).
 * Also includes every year present in `yearsFromData` and `selectedYear`.
 * Does not invent empty past years without data.
 */
export function buildYearOptions(
  yearsFromData: Iterable<number>,
  selectedYear: number,
  now: Date = new Date(),
): number[] {
  const current = now.getFullYear();
  const years = new Set<number>();
  years.add(current);
  years.add(current + 1);
  if (Number.isFinite(selectedYear) && selectedYear > 0) {
    years.add(Math.trunc(selectedYear));
  }
  for (const y of yearsFromData) {
    if (Number.isFinite(y) && y > 0) years.add(Math.trunc(y));
  }
  return Array.from(years).sort((a, b) => b - a);
}
