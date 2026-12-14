import { describe, expect, it } from "vitest";
import {
  displayNameFromUser,
  resolveActiveCompanyId,
} from "@/lib/company/active-company";

describe("resolveActiveCompanyId", () => {
  const companies = [
    { id: "b", name: "Beta", workspace_id: "w1" },
    { id: "a", name: "Alpha", workspace_id: "w1" },
  ];

  it("returns null when there are no companies", () => {
    expect(resolveActiveCompanyId([], "a")).toBeNull();
  });

  it("auto-selects the only company", () => {
    expect(
      resolveActiveCompanyId(
        [{ id: "only", name: "Solo", workspace_id: "w1" }],
        null,
      ),
    ).toBe("only");
  });

  it("restores a valid stored company", () => {
    expect(resolveActiveCompanyId(companies, "b")).toBe("b");
  });

  it("falls back to first by name when stored is invalid", () => {
    expect(resolveActiveCompanyId(companies, "missing")).toBe("a");
  });
});

describe("displayNameFromUser", () => {
  it("prefers full name", () => {
    expect(
      displayNameFromUser({ fullName: "Edgardo", email: "ed@example.com" }),
    ).toBe("Edgardo");
  });

  it("falls back to email local part", () => {
    expect(
      displayNameFromUser({ fullName: null, email: "edgardo@example.com" }),
    ).toBe("edgardo");
  });
});
