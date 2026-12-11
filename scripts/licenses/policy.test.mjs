import { describe, expect, it } from "vitest";
import { isLicenseAllowed, parseLicenseExpression } from "./policy.mjs";

describe("parseLicenseExpression", () => {
  it("splits AND-terms into OR-options", () => {
    expect(parseLicenseExpression("(MIT OR Apache-2.0) AND Unicode-3.0")).toEqual([
      ["MIT", "Apache-2.0"],
      ["Unicode-3.0"],
    ]);
  });

  it("reads the legacy slash form and drops exceptions", () => {
    expect(parseLicenseExpression("MIT/Apache-2.0")).toEqual([["MIT", "Apache-2.0"]]);
    expect(parseLicenseExpression("Apache-2.0 WITH LLVM-exception OR MIT")).toEqual([
      ["Apache-2.0", "MIT"],
    ]);
  });
});

describe("isLicenseAllowed", () => {
  it.each([
    "MIT",
    "ISC",
    "(MIT AND Zlib)",
    "MIT OR Apache-2.0 OR LGPL-2.1-or-later",
    "OFL-1.1",
    "MPL-2.0",
  ])("allows %s", (expression) => expect(isLicenseAllowed(expression)).toBe(true));

  it.each(["GPL-3.0-only", "AGPL-3.0-or-later", "MIT AND GPL-2.0-only", "", undefined, "UNKNOWN"])(
    "refuses %s",
    (expression) => expect(isLicenseAllowed(expression)).toBe(false),
  );
});
