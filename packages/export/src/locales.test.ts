import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { exportLocales } from "./locales";

const project = { ...createProject("p"), locales: ["ru", "en", "de"], defaultLocale: "ru" };

describe("exportLocales", () => {
  it("resolves default, all and lists in project order", () => {
    expect(exportLocales(project, { locales: "default" })).toEqual(["ru"]);
    expect(exportLocales(project, { locales: "all" })).toEqual(["ru", "en", "de"]);
    expect(exportLocales(project, { locales: ["de", "en", "fr"] })).toEqual(["en", "de"]);
    expect(exportLocales(project, { locales: ["fr"] })).toEqual(["ru"]);
  });
});
