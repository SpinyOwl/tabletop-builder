import { describe, expect, it } from "vitest";
import { createComponent, createProject } from "@ttb/core";
import { templateOptions } from "./templateOptions";

describe("deck template options", () => {
  it("offers every template, the current template's size first", () => {
    const project = createProject("p", "deck");
    const current = project.components[0]!;
    project.components.unshift(createComponent("board", { id: "map", name: "Map" }));
    project.components.push(
      createComponent("token", { id: "coin", name: "Coin" }),
      createComponent("character", {
        id: "hero",
        name: "Hero",
        width: current.width,
        height: current.height,
      }),
    );
    const ids = templateOptions(project, current.id).map((o) => o.value);
    expect(ids).toEqual([current.id, "hero", "map", "coin"]);
  });

  it("keeps project order when the current template is missing", () => {
    const project = createProject("p", "deck");
    const ids = templateOptions(project, "gone").map((o) => o.value);
    expect(ids).toEqual(project.components.map((c) => c.id));
  });
});
