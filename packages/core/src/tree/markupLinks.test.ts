import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { htmlCardFixture } from "../test/htmlCard";
import { hasHtml } from "./markupLinks";
import { brokenReferences } from "./references";
import { deleteResource, findUsages, renameResource } from "./resourceActions";

function project() {
  const p = createProject("p");
  const { template, markup } = htmlCardFixture(p);
  markup.html = '<link rel="stylesheet" href="styles/My base.css"><p/>';
  p.stylesheets.push({ id: "s1", name: "My base", css: "", folder: undefined });
  return { p, template, markup };
}

describe("markup links", () => {
  it("finds templates drawn by a markup and markups linking a stylesheet", () => {
    const { p, template, markup } = project();
    expect(findUsages(p, { kind: "markup", id: markup.id })).toEqual([
      { kind: "template", id: template.id },
    ]);
    expect(findUsages(p, { kind: "stylesheet", id: "s1" })).toEqual([
      { kind: "markup", id: markup.id },
    ]);
  });

  it("rewrites links when a stylesheet is renamed", () => {
    const { p, markup } = project();
    renameResource(p, { kind: "stylesheet", id: "s1" }, "Cards");
    expect(markup.html).toContain('href="styles/Cards.css"');
    expect(findUsages(p, { kind: "stylesheet", id: "s1" })).toHaveLength(1);
  });

  it("reports html blocks whose markup was deleted", () => {
    const { p, template, markup } = project();
    deleteResource(p, { kind: "markup", id: markup.id });
    expect(brokenReferences(p)).toEqual([
      {
        kind: "brokenReference",
        from: { kind: "template", id: template.id },
        to: { kind: "markup", id: markup.id },
      },
    ]);
  });
});

describe("hasHtml", () => {
  it("finds html nodes on either side", () => {
    const { p, template } = project();
    const plain = p.templates.filter((c) => c !== template);
    expect(hasHtml(plain)).toBe(false);
    expect(hasHtml([...plain, template])).toBe(true);
  });
});
