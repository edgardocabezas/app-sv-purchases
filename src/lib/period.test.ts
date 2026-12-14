import { describe, expect, it } from "vitest";
import { buildYearOptions, previousPeriod } from "./period";

describe("previousPeriod", () => {
  it("maps November to October of the same year", () => {
    expect(previousPeriod(new Date(2026, 10, 15))).toEqual({
      year: 2026,
      month: 10,
    });
  });

  it("maps January to December of the previous year", () => {
    expect(previousPeriod(new Date(2026, 0, 1))).toEqual({
      year: 2025,
      month: 12,
    });
  });
});

describe("buildYearOptions", () => {
  it("always includes current and next calendar year", () => {
    const years = buildYearOptions([], 2026, new Date("2026-11-17T00:00:00Z"));
    expect(years).toEqual([2027, 2026]);
  });

  it("includes document years and selected year without inventing empty past years", () => {
    const years = buildYearOptions(
      [2020, 2026],
      2025,
      new Date("2026-11-17T00:00:00Z"),
    );
    expect(years[0]).toBe(2027);
    expect(years).toContain(2026);
    expect(years).toContain(2025);
    expect(years).toContain(2020);
    expect(years).not.toContain(2021);
    expect(years).not.toContain(2019);
  });

  it("keeps January-of-next-year selectable while still in the prior year", () => {
    const years = buildYearOptions(
      [],
      2026,
      new Date("2026-12-15T00:00:00Z"),
    );
    expect(years).toContain(2027);
  });
});
