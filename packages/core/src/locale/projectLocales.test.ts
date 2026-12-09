import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import {
  addLocale,
  localeCode,
  removeLocale,
  setDefaultLocale,
  setFallbackFont,
  shownLocale,
} from "./projectLocales";

describe("project languages", () => {
  it("normalises and validates codes", () => {
    expect(localeCode(" RU ")).toBe("ru");
    expect(localeCode("pt_BR")).toBe("pt-BR");
    expect(localeCode("русский")).toBeUndefined();
  });

  it("adds, defaults and removes languages", () => {
    const p = createProject("Spells");
    expect(addLocale(p, "ru")).toBe(true);
    expect(addLocale(p, "RU")).toBe(false);
    expect(addLocale(p, "??")).toBe(false);
    p.fallbackFonts = { ru: "Noto Serif" };
    setDefaultLocale(p, "ru");
    setDefaultLocale(p, "de");
    expect(p.defaultLocale).toBe("ru");
    removeLocale(p, "ru");
    expect(p.locales).toEqual(["en", "ru"]);
    setDefaultLocale(p, "en");
    removeLocale(p, "ru");
    expect(p.locales).toEqual(["en"]);
    expect(p.fallbackFonts).toEqual({});
  });

  it("sets and clears fallback fonts", () => {
    const p = createProject("Spells");
    setFallbackFont(p, "ja", "Noto Sans JP");
    expect(p.fallbackFonts).toEqual({ ja: "Noto Sans JP" });
    setFallbackFont(p, "ja", " ");
    expect(p.fallbackFonts).toEqual({});
  });

  it("shows the chosen language only while the project has it", () => {
    const p = createProject("Spells");
    addLocale(p, "ru");
    expect(shownLocale(p, "ru")).toBe("ru");
    expect(shownLocale(p, "de")).toBe("en");
    expect(shownLocale(p, null)).toBe("en");
  });
});
