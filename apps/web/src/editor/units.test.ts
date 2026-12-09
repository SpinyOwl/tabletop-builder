import { describe, expect, it } from "vitest";
import { MESSAGES } from "../i18n/messages";
import { formatMm, formatSizeMm, unitLabel } from "./units";

const ru = (key: keyof (typeof MESSAGES)["ru"]) => MESSAGES.ru[key];
const en = (key: keyof (typeof MESSAGES)["en"]) => MESSAGES.en[key];

describe("units", () => {
  it("spells millimetres in the UI language", () => {
    expect(unitLabel("mm", ru)).toBe("мм");
    expect(unitLabel("mm", en)).toBe("mm");
  });

  it("keeps symbol units as they are", () => {
    expect(unitLabel("°", ru)).toBe("°");
  });

  it("formats sizes and lengths", () => {
    expect(formatSizeMm(63, 88, ru)).toBe("63 × 88 мм");
    expect(formatMm(0.5, en)).toBe("0.5 mm");
  });
});
