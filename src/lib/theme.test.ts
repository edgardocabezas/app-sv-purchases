import { describe, expect, it } from "vitest";
import {
  THEME_BOOTSTRAP_SCRIPT,
  THEME_STORAGE_KEY,
  isThemeMode,
} from "@/lib/theme";

describe("theme helpers", () => {
  it("accepts only light and dark modes", () => {
    expect(isThemeMode("light")).toBe(true);
    expect(isThemeMode("dark")).toBe(true);
    expect(isThemeMode("system")).toBe(false);
    expect(isThemeMode(null)).toBe(false);
  });

  it("bootstraps from the anexo-theme storage key", () => {
    expect(THEME_STORAGE_KEY).toBe("anexo-theme");
    expect(THEME_BOOTSTRAP_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_BOOTSTRAP_SCRIPT).toContain('t==="dark"');
    expect(THEME_BOOTSTRAP_SCRIPT).toContain('classList.add("dark")');
  });
});
