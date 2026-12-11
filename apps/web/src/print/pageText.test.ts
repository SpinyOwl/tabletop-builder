import { describe, expect, it } from "vitest";
import { imposeSheets, printPages } from "@ttb/export";
import { createPrintProfile } from "@ttb/core";
import { format } from "../i18n/locale";
import { MESSAGES, type MessageKey } from "../i18n/messages";
import { assemblyText, pageLabel, printCount } from "./pageText";

const t = (key: MessageKey, vars?: Record<string, string | number>) =>
  format(MESSAGES.ru[key], vars);

describe("pageLabel", () => {
  it("names the assembly page and each tile of a large board", () => {
    const profile = createPrintProfile();
    const { sheets } = imposeSheets([{ width: 500, height: 500 }], profile);
    const pages = printPages(sheets, profile.duplex);
    expect(pages.map((p, i) => pageLabel(t, p, i)).slice(0, 3)).toEqual([
      "Стр. 1 · схема сборки",
      "Стр. 2 · лист A1",
      "Стр. 3 · лист A2",
    ]);
  });

  it("keeps front and back for card sheets", () => {
    const profile = createPrintProfile({
      duplex: { enabled: true, flip: "long", offsetX: 0, offsetY: 0 },
    });
    const { sheets } = imposeSheets([{ width: 63, height: 88 }], profile);
    const pages = printPages(sheets, profile.duplex);
    expect(pages.map((p, i) => pageLabel(t, p, i))).toEqual(["Стр. 1 · лицо", "Стр. 2 · оборот"]);
  });
});

describe("assemblyText", () => {
  it("has a title and three steps", () => {
    const text = assemblyText(t);
    expect(text.title).toBe("Схема сборки");
    expect(text.steps).toHaveLength(3);
  });
});

describe("printCount", () => {
  const pagesFor = (sizes: { width: number; height: number }[], fullPage = false) => {
    const profile = createPrintProfile();
    const tiling = { ...profile.tiling, fullPage };
    const { sheets } = imposeSheets(sizes, { ...profile, tiling });
    return printPages(sheets, profile.duplex);
  };
  const board = { width: 500, height: 500 };
  const card = { width: 63, height: 88 };

  it("counts pieces, whatever template made them", () => {
    expect(printCount(t, "ru", pagesFor([card]), 1)).toBe("1 стр., 1 деталь");
    const token = { width: 25, height: 25, shape: { kind: "ellipse" as const } };
    expect(printCount(t, "ru", pagesFor([card, token, token]), 3)).toBe("2 стр., 3 детали");
    expect(printCount(t, "ru", pagesFor(Array(61).fill(token)), 61)).toBe("2 стр., 61 деталь");
    expect(printCount(t, "ru", [], 0)).toBe("0 стр., 0 деталей");
  });

  it("names a board too big for the paper and the sheets its tiles take", () => {
    expect(printCount(t, "ru", pagesFor([board]), 1)).toBe("7 стр., 1 поле на 6 листах");
    expect(printCount(t, "ru", pagesFor([card, card, board]), 3)).toBe(
      "8 стр., 2 детали, 1 поле на 6 листах",
    );
  });

  it("counts full-page boards for print shops as pieces", () => {
    expect(printCount(t, "ru", pagesFor([board, board], true), 2)).toBe("2 стр., 2 детали");
  });
});
