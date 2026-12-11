import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { splitHint } from "./format";
import { Hint } from "./Hint";

const LONG =
  "Круглые жетоны ложатся смещёнными рядами, если так помещается больше. Зазор между контурами — поле «Зазор» выше.";

describe("hint", () => {
  it("keeps a short hint whole and folds a long one after its first sentence", () => {
    expect(splitHint("Выделите слой.")).toEqual(["Выделите слой.", ""]);
    expect(splitHint(LONG)).toEqual([
      "Круглые жетоны ложатся смещёнными рядами, если так помещается больше.",
      "Зазор между контурами — поле «Зазор» выше.",
    ]);
  });

  it("unfolds the rest of a long hint with ⓘ", () => {
    render(
      <I18nProvider>
        <Hint text={LONG} />
      </I18nProvider>,
    );
    expect(screen.queryByText(/Зазор между/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Подробнее" }));
    expect(screen.getByText(/Зазор между/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Свернуть" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
  });
});
