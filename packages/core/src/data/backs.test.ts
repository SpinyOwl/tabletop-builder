import { describe, expect, it } from "vitest";
import { pathToCustomShape } from "../shape/convert";
import { createTemplate, createGroup, createNode, createProject } from "../model/factory";
import type { Template } from "../model/template";
import type { Project } from "../model/project";
import {
  backCandidates,
  backMismatch,
  cardBack,
  isFoldingLayout,
  sharedBackMismatch,
} from "./backs";
import { addVariant, resolveTemplate } from "./variants";
import { addMatchingBack } from "./matchingBack";
import { backDiagnostics } from "../locale/diagnostics";

function setup() {
  const project = createProject("p");
  const add = (c: Template) => (project.templates.push(c), c);
  const face = add(createTemplate("card", { id: "face", name: "Face" }));
  const back = add(createTemplate("card", { id: "back", name: "Back" }));
  const other = add(createTemplate("card", { id: "other", name: "Other deck face" }));
  project.decks.push(
    { id: "d1", name: "D1", template: "face", table: "t", overrides: {} },
    { id: "d2", name: "D2", template: "other", table: "t", overrides: {} },
  );
  return { project, add, face, back, other };
}

const ids = (project: Project, c: Template) =>
  backCandidates(project, c).map((x) => [x.template.id, x.group, x.mismatch]);

describe("cardBack", () => {
  it("draws the shared back's face", () => {
    const { project, face, back } = setup();
    face.sharedBack = "back";
    expect(cardBack(project, face)).toEqual({ template: back, side: "face" });
  });

  it("falls back to the template's own back side, then to none", () => {
    const { project, face } = setup();
    face.sharedBack = "missing";
    expect(cardBack(project, face)).toBeUndefined();
    face.back = createGroup([], "Back");
    expect(cardBack(project, face)).toEqual({ template: face, side: "back" });
  });

  it("lets a variant inherit its base's shared back or pick its own", () => {
    const { project, face, back, other } = setup();
    face.sharedBack = "back";
    const variant = addVariant(project, face.id, "Gold")!;
    expect(cardBack(project, resolveTemplate(project, variant))?.template.id).toBe(back.id);
    variant.sharedBack = other.id;
    expect(cardBack(project, resolveTemplate(project, variant))?.template.id).toBe(other.id);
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
    expect(backMismatch(project, face, add(createTemplate("token")))).toBe("unrelated");
    expect(
      backMismatch(project, face, add(createTemplate("character", { width: 63, height: 88 }))),
    ).toBe(undefined);
    expect(backMismatch(project, face, add(createTemplate("card", { width: 70 })))).toBe("size");
    expect(backMismatch(project, face, add(createTemplate("card", { width: 63.04 })))).toBe(
      undefined,
    );
    const round = add(createTemplate("card", { shape: { kind: "ellipse" } }));
    expect(backMismatch(project, face, round)).toBe("shape");
    const dial = add(
      createTemplate("card", {
        parts: [{ id: "p", name: "Dial", nodes: [], outline: "auto", separate: true }],
      }),
    );
    expect(backMismatch(project, face, dial)).toBe("parts");
    const linked = add(createTemplate("card", { sharedBack: "back" }));
    expect(backMismatch(project, face, linked)).toBeUndefined();
  });

  it("compares hex orientation and custom outlines", () => {
    const { project, add } = setup();
    const hex = (orientation: "pointy" | "flat") =>
      add(createTemplate("token", { shape: { kind: "hex", orientation } }));
    expect(backMismatch(project, hex("pointy"), hex("flat"))).toBe("shape");
    const path = (d: string) => add(createTemplate("token", { shape: pathToCustomShape(d)! }));
    expect(backMismatch(project, path("M0 0H1V1Z"), path("M0 0H1V1Z"))).toBeUndefined();
    expect(backMismatch(project, path("M0 0H1V1Z"), path("M0 0H2V1Z"))).toBe("shape");
  });
});

describe("backCandidates", () => {
  it("lists backs, then faces of other decks, then unfit ones; hides itself and unrelated pieces", () => {
    const { project, add, face } = setup();
    add(createTemplate("token", { id: "tok" }));
    add(createTemplate("card", { id: "big", width: 90 }));
    addVariant(project, face.id, "Gold");
    expect(ids(project, face)).toEqual([
      ["back", "backs", undefined],
      ["other", "faces", undefined],
      ["big", "unfit", "size"],
    ]);
  });
});

describe("shared back problems", () => {
  it("reports a template whose shared back does not fit", () => {
    const { project, add, face } = setup();
    add(createTemplate("card", { id: "wide", width: 88, height: 63 }));
    face.sharedBack = "wide";
    expect(sharedBackMismatch(project, face)).toBe("size");
    expect(backDiagnostics(project)).toEqual([
      { kind: "badBack", template: "face", back: "wide", reason: "size" },
    ]);
    face.sharedBack = "back";
    expect(backDiagnostics(project)).toEqual([]);
  });
});

describe("isFoldingLayout", () => {
  it("is true for a face with a fold line", () => {
    const fold = createNode({ type: "dieline", name: "Fold", d: "M0 0H1", kind: "fold" });
    expect(isFoldingLayout(createTemplate("token", { face: createGroup([fold], "Face") }))).toBe(
      true,
    );
    expect(isFoldingLayout(createTemplate("token"))).toBe(false);
  });
});

describe("addMatchingBack", () => {
  it("adds a fitting back right after the template and links it", () => {
    const { project, add } = setup();
    const hex = add(
      createTemplate("token", {
        id: "hex",
        width: 26,
        height: 30,
        shape: { kind: "hex", orientation: "flat" },
        bleed: 2,
      }),
    );
    hex.back = createGroup([], "Back");
    const back = addMatchingBack(project, "hex", "Hex back")!;
    expect(project.templates.indexOf(back)).toBe(project.templates.indexOf(hex) + 1);
    expect(back).toMatchObject({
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
