import { describe, expect, it } from "vitest";
import type { Node } from "../model/node";
import type { Template } from "../model/template";
import { walk } from "../model/tree";
import { createDemoProject } from "./demo";
import { TEMPLATE_PRESETS } from "./templates";

/**
 * Layer types the editor can add or make: tools, the insert bar, Ctrl+G and
 * interactions. Update with the UI; a type missing here is a gap the demo or a
 * preset would show but nobody could rebuild.
 */
const BUILDABLE = new Set<Node["type"]>([
  "group",
  "rect",
  "ellipse",
  "text",
  "image",
  "gear",
  "grid",
  "track",
  "repeat",
  "html",
  "dieline",
  "hole",
]);

/** Free paths come only as text-on-arc guides; other paths must follow the outline. */
function isBuildable(node: Node): boolean {
  if (node.type === "path") return !!node.outline || node.export.guide;
  return BUILDABLE.has(node.type);
}

function gaps(templates: Template[]): string[] {
  const found: string[] = [];
  for (const template of templates)
    for (const side of [template.face, ...(template.back ? [template.back] : [])])
      walk(
        side,
        (n) => void (isBuildable(n) || found.push(`${template.name} › ${n.name || n.type}`)),
      );
  return found;
}

describe("demo and presets are buildable in the editor", () => {
  it.each(["ru", "en"] as const)("demo project (%s)", (lang) => {
    expect(gaps(createDemoProject("Demo", lang).templates)).toEqual([]);
  });

  it("template presets", () => {
    expect(gaps(TEMPLATE_PRESETS.map((preset) => preset.build()))).toEqual([]);
  });
});
