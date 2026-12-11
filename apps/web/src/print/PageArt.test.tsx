import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createComponent } from "@ttb/core";
import { imposeSheets, printPages, type ExportCard } from "@ttb/export";
import { createContext } from "@ttb/render-svg";
import { I18nProvider } from "../i18n/I18nProvider";
import { PageArt } from "./PageArt";

afterEach(cleanup);

const duplex = { enabled: false, flip: "long" as const, offsetX: 0, offsetY: 0 };
const settings = {
  paper: { width: 210, height: 297 },
  orientation: "portrait" as const,
  margin: 5,
  gap: 0,
  bleed: 3,
};

function firstPage(shape: ExportCard["component"]["shape"]) {
  const component = { ...createComponent("token", { width: 25, height: 25 }), shape };
  const cards: ExportCard[] = Array.from({ length: 3 }, () => ({
    component,
    scope: { req: { locale: "en", fallback: "en" } } as ExportCard["scope"],
    name: "t",
  }));
  const { sheets } = imposeSheets(
    cards.map((c) => c.component),
    settings,
  );
  return { page: printPages(sheets, duplex)[0]!, cards };
}

function cutPaths(shape: ExportCard["component"]["shape"]) {
  const { page, cards } = firstPage(shape);
  const { container } = render(
    <I18nProvider>
      <PageArt
        page={page}
        index={0}
        cards={cards}
        base={createContext({ target: "print" })}
        cropMarks
        cutLines={false}
      />
    </I18nProvider>,
  );
  return container.querySelectorAll("#cut path");
}

describe("PageArt", () => {
  it("shows where packed tokens are cut even with cut files off", () => {
    expect(cutPaths({ kind: "ellipse" })).toHaveLength(3);
  });

  it("leaves a card grid to its crop marks", () => {
    expect(cutPaths({ kind: "rect" })).toHaveLength(0);
  });
});
