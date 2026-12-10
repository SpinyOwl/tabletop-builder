import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { htmlCardFixture } from "../test/htmlCard";
import { brokenReferences } from "./references";
import { deleteResource, findUsages, renameResource } from "./resourceActions";

function project() {
  const p = createProject("p");
  const { component, markup } = htmlCardFixture(p);
  markup.html = '<link rel="stylesheet" href="styles/My base.css"><p/>';
  p.stylesheets.push({ id: "s1", name: "My base", css: "", folder: undefined });
  return { p, component, markup };
}

describe("markup links", () => {
  it("finds components drawn by a markup and markups linking a stylesheet", () => {
    const { p, component, markup } = project();
    expect(findUsages(p, { kind: "markup", id: markup.id })).toEqual([
      { kind: "component", id: component.id },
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
    const { p, component, markup } = project();
    deleteResource(p, { kind: "markup", id: markup.id });
    expect(brokenReferences(p)).toEqual([
      {
        kind: "brokenReference",
        from: { kind: "component", id: component.id },
        to: { kind: "markup", id: markup.id },
      },
    ]);
  });
});
