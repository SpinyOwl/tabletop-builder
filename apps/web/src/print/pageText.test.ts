import { describe, expect, it } from "vitest";
import { imposeSheets, printPages } from "@ttb/export";
import { createPrintProfile } from "@ttb/core";
import { format } from "../i18n/locale";
import { MESSAGES, type MessageKey } from "../i18n/messages";
import { assemblyText, pageLabel } from "./pageText";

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
