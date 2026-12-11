import { describe, expect, it } from "vitest";
import { ComponentSchema } from "../model/component";
import { BUILTIN_ICONS } from "./icons";
import { findComponentPreset, COMPONENT_PRESETS } from "./components";

describe("component presets", () => {
  it.each(COMPONENT_PRESETS.map((t) => [t.id, t] as const))(
    "%s builds a valid component",
    (_, t) => {
      const c = t.build();
      expect("kind" in c).toBe(false);
      expect(ComponentSchema.parse(JSON.parse(JSON.stringify(c)))).toBeTruthy();
      expect(c.face.children.length).toBeGreaterThan(0);
    },
  );

  it("gives fresh ids on every build", () => {
    const t = COMPONENT_PRESETS[0]!;
    expect(t.build().id).not.toBe(t.build().id);
  });

  it("finds a template by id", () => {
    expect(findComponentPreset(COMPONENT_PRESETS[0]!.id)).toBe(COMPONENT_PRESETS[0]);
    expect(findComponentPreset("missing")).toBeUndefined();
  });

  it("has unique icon codes", () => {
    const codes = BUILTIN_ICONS.map((i) => i.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
