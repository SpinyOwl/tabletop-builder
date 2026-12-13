import { describe, expect, it } from "vitest";
import { createProject, type Template } from "@ttb/core";
import { createContext, toSvgString } from "@ttb/render-svg";
import { partsAssemblyPages } from "./partsAssembly";
import { partsAssemblyText } from "./partsAssemblyText";
import { printPieces } from "./plies";
import { planExport } from "./plan";

const paper = { width: 210, height: 297 };
/** Text stays text (no outliner), each character 2 mm wide. */
const ctx = createContext({ measure: (text: string) => text.length * 2 });

function heroCards(edit?: (hero: Template) => void, preset: "dial" | "deck" = "dial") {
  const project = createProject("Heroes", preset);
  if (edit) edit(project.templates[0]!);
  const set = planExport(
    project,
    { kind: "project" },
    { locales: [], fileNamePattern: "{{Name}}" },
    "2026-12-10",
  ).sets[0]!;
  return printPieces(set).cards;
}

const textOf = (pages: ReturnType<typeof partsAssemblyPages>) =>
  pages
    .map((p) => toSvgString(p))
    .join("")
    .replace(/<[^>]+>/g, "\n");

describe("assembly sheet", () => {
  it("has no pages when nothing has separate parts", () => {
    expect(
      partsAssemblyPages({ cards: heroCards(undefined, "deck"), locale: "en", paper, ctx }),
    ).toEqual([]);
  });

  it("shows each card design once with numbered steps and the fasteners for every card", () => {
    const pages = partsAssemblyPages({ cards: heroCards(), locale: "en", paper, ctx });
    expect(pages).toHaveLength(1);
    const text = textOf(pages);
    expect(text).toContain("Assembly");
    expect(text).toContain("1. Cut out the base and the parts");
    expect(text).toMatch(/2\. Stack the layers from the bottom/);
    expect(text.replace(/\s+/g, " ")).toContain(
      "1 «Backing» (paper, 0.3 mm), 2 «Health dial» (paper, 0.3 mm), 3 «Base»",
    );
    expect(text).toContain("3. Cut out the windows.");
    expect(text).toContain("4. Pierce the marked holes");
    expect(text).toMatch(/5\. Line up «Health dial» with the hole/);
    expect(text).toContain("You need:");
    // Three heroes, one dial each.
    expect(text).toContain("• 3 × brad (paper fastener), hole 3 mm");
    const svg = toSvgString(pages[0]!);
    expect(svg).toContain('stroke-dasharray="1.5 1"');
  });

  it("speaks the export language and the chosen fastener", () => {
    const glued = heroCards((hero) => {
      const joint = hero.joints[0]!;
      if (joint.type === "rotate") joint.fastener = { kind: "none" };
    });
    const text = textOf(partsAssemblyPages({ cards: glued, locale: "ru-RU", paper, ctx }));
    expect(text).toContain("Сборка");
    expect(text).toContain("Приклейте «Health dial» к основе");
    expect(text).not.toContain("Проколите");
    expect(text).not.toContain("Понадобится");
  });

  it("starts a new page when the next card design does not fit", () => {
    const cards = heroCards();
    const second = cards.map((c) =>
      c.mechanics?.kind === "base"
        ? { ...c, template: { ...c.template, id: `${c.template.id}2` } }
        : c,
    );
    const pages = partsAssemblyPages({
      cards: [...cards, ...second],
      locale: "en",
      paper: { width: 210, height: 160 },
      ctx,
    });
    expect(pages.length).toBeGreaterThan(1);
    expect(textOf(pages).match(/Assembly/g)).toHaveLength(pages.length);
  });
});

describe("assembly text", () => {
  it("falls back to English for languages it doesn't have", () => {
    expect(partsAssemblyText("fr").title).toBe("Assembly");
    expect(partsAssemblyText("RU").title).toBe("Сборка");
  });
});
