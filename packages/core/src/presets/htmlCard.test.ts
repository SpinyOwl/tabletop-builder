import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { addHtmlCard, addTextResource, STARTER_MARKUP } from "./htmlCard";

describe("HTML card preset", () => {
  it("adds a markup and a card covered, bleed included, by one html node", () => {
    const project = createProject("p");
    const { component, markup } = addHtmlCard(project, "Spell");
    expect(project.markups).toEqual([markup]);
    expect(markup).toMatchObject({ name: "Spell", html: STARTER_MARKUP });
    const [node] = component.face.children;
    expect(node).toMatchObject({
      type: "html",
      markup: markup.id,
      w: component.width + 2 * component.bleed,
      h: component.height + 2 * component.bleed,
      transform: { x: -component.bleed, y: -component.bleed },
      vars: { "--bleed": "3mm", "--safe": "3mm" },
    });
  });

  it("numbers names already taken", () => {
    const project = createProject("p");
    addHtmlCard(project, "Spell");
    expect(addHtmlCard(project, "Spell").markup.name).toBe("Spell 2");
    addTextResource(project, "stylesheet", "base");
    const id = addTextResource(project, "stylesheet", "base");
    expect(project.stylesheets.find((s) => s.id === id)!.name).toBe("base 2");
    const markupId = addTextResource(project, "markup", "M");
    expect(project.markups.find((m) => m.id === markupId)!.html).toBe("");
  });
});
