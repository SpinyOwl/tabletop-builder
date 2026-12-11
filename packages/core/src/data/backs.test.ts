import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, createProject } from "../model/factory";
import type { Component } from "../model/component";
import type { Project } from "../model/project";
import {
  backCandidates,
  backMismatch,
  cardBack,
  isFoldingLayout,
  sharedBackMismatch,
} from "./backs";
import { addVariant, resolveComponent } from "./variants";
import { addMatchingBack } from "./matchingBack";
import { backDiagnostics } from "../locale/diagnostics";

function setup() {
  const project = createProject("p");
  const add = (c: Component) => (project.components.push(c), c);
  const face = add(createComponent("card", { id: "face", name: "Face" }));
  const back = add(createComponent("card", { id: "back", name: "Back" }));
  const other = add(createComponent("card", { id: "other", name: "Other deck face" }));
  project.decks.push(
    { id: "d1", name: "D1", template: "face", table: "t", overrides: {} },
    { id: "d2", name: "D2", template: "other", table: "t", overrides: {} },
  );
  return { project, add, face, back, other };
}

const ids = (project: Project, c: Component) =>
  backCandidates(project, c).map((x) => [x.component.id, x.group, x.mismatch]);

describe("cardBack", () => {
  it("draws the shared back's face", () => {
    const { project, face, back } = setup();
    face.sharedBack = "back";
    expect(cardBack(project, face)).toEqual({ component: back, side: "face" });
  });

  it("falls back to the component's own back side, then to none", () => {
    const { project, face } = setup();
    face.sharedBack = "missing";
    expect(cardBack(project, face)).toBeUndefined();
    face.back = createGroup([], "Back");
    expect(cardBack(project, face)).toEqual({ component: face, side: "back" });
  });

  it("lets a variant inherit its base's shared back or pick its own", () => {
    const { project, face, back, other } = setup();
    face.sharedBack = "back";
    const variant = addVariant(project, face.id, "Gold")!;
    expect(cardBack(project, resolveComponent(project, variant))?.component.id).toBe(back.id);
    variant.sharedBack = other.id;
    expect(cardBack(project, resolveComponent(project, variant))?.component.id).toBe(other.id);
  });
});

describe("backMismatch", () => {
  it("accepts a back of the same size and outline, whatever preset made it", () => {
    const { project, face, back } = setup();
    expect(backMismatch(project, face, back)).toBeUndefined();
  });

  it("names what does not fit", () => {
    const { project, add, face } = setup();
    const variant = addVariant(project, face.id, "Gold")!;
    expect(backMismatch(project, face, face)).toBe("self");
    expect(backMismatch(project, face, variant)).toBe("self");
    expect(backMismatch(project, variant, face)).toBe("self");
    expect(backMismatch(project, face, add(createComponent("token")))).toBe("unrelated");
    expect(
      backMismatch(project, face, add(createComponent("character", { width: 63, height: 88 }))),
    ).toBe(undefined);
    expect(backMismatch(project, face, add(createComponent("card", { width: 70 })))).toBe("size");
    expect(backMismatch(project, face, add(createComponent("card", { width: 63.04 })))).toBe(
      undefined,
    );
    const round = add(createComponent("card", { shape: { kind: "ellipse" } }));
    expect(backMismatch(project, face, round)).toBe("shape");
    const dial = add(
      createComponent("card", {
        parts: [{ id: "p", name: "Dial", nodes: [], outline: "auto", separate: true }],
      }),
    );
    expect(backMismatch(project, face, dial)).toBe("parts");
    const linked = add(createComponent("card", { sharedBack: "back" }));
    expect(backMismatch(project, face, linked)).toBeUndefined();
  });

  it("compares hex orientation and custom outlines", () => {
    const { project, add } = setup();
    const hex = (orientation: "pointy" | "flat") =>
      add(createComponent("token", { shape: { kind: "hex", orientation } }));
    expect(backMismatch(project, hex("pointy"), hex("flat"))).toBe("shape");
    const path = (d: string) => add(createComponent("token", { shape: { kind: "path", d } }));
    expect(backMismatch(project, path("M0 0H1"), path("M0 0H1"))).toBeUndefined();
    expect(backMismatch(project, path("M0 0H1"), path("M0 0H2"))).toBe("shape");
  });
});

describe("backCandidates", () => {
  it("lists backs, then faces of other decks, then unfit ones; hides itself and unrelated pieces", () => {
    const { project, add, face } = setup();
    add(createComponent("token", { id: "tok" }));
    add(createComponent("card", { id: "big", width: 90 }));
    addVariant(project, face.id, "Gold");
    expect(ids(project, face)).toEqual([
      ["back", "backs", undefined],
      ["other", "faces", undefined],
      ["big", "unfit", "size"],
    ]);
  });
});

describe("shared back problems", () => {
  it("reports a component whose shared back does not fit", () => {
    const { project, add, face } = setup();
    add(createComponent("card", { id: "wide", width: 88, height: 63 }));
    face.sharedBack = "wide";
    expect(sharedBackMismatch(project, face)).toBe("size");
    expect(backDiagnostics(project)).toEqual([
      { kind: "badBack", component: "face", back: "wide", reason: "size" },
    ]);
    face.sharedBack = "back";
    expect(backDiagnostics(project)).toEqual([]);
  });
});

describe("isFoldingLayout", () => {
  it("is true for a face with a fold line", () => {
    const fold = createNode({ type: "dieline", name: "Fold", d: "M0 0H1", kind: "fold" });
    expect(isFoldingLayout(createComponent("token", { face: createGroup([fold], "Face") }))).toBe(
      true,
    );
    expect(isFoldingLayout(createComponent("token"))).toBe(false);
  });
});

describe("addMatchingBack", () => {
  it("adds a fitting back right after the component and links it", () => {
    const { project, add } = setup();
    const hex = add(
      createComponent("token", {
        id: "hex",
        width: 26,
        height: 30,
        shape: { kind: "hex", orientation: "flat" },
        bleed: 2,
      }),
    );
    hex.back = createGroup([], "Back");
    const back = addMatchingBack(project, "hex", "Hex back")!;
    expect(project.components.indexOf(back)).toBe(project.components.indexOf(hex) + 1);
    expect(back).toMatchObject({
      kind: "token",
      width: 26,
      height: 30,
      bleed: 2,
      name: "Hex back",
    });
    expect(hex.sharedBack).toBe(back.id);
    expect(hex.back).toBeUndefined();
    expect(backMismatch(project, hex, back)).toBeUndefined();
    expect(addMatchingBack(project, "hex", "Hex back")!.name).toBe("Hex back 2");
    expect(addMatchingBack(project, "missing", "x")).toBeUndefined();
  });
});
