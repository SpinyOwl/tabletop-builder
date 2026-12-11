import { describe, expect, it } from "vitest";
import { TemplateSchema } from "../model/template";
import { BUILTIN_ICONS } from "./icons";
import { findTemplatePreset, TEMPLATE_PRESETS } from "./templates";

describe("template presets", () => {
  it.each(TEMPLATE_PRESETS.map((t) => [t.id, t] as const))("%s builds a valid template", (_, t) => {
    const c = t.build();
    expect("kind" in c).toBe(false);
    expect(TemplateSchema.parse(JSON.parse(JSON.stringify(c)))).toBeTruthy();
    expect(c.face.children.length).toBeGreaterThan(0);
  });

  it("gives fresh ids on every build", () => {
    const t = TEMPLATE_PRESETS[0]!;
    expect(t.build().id).not.toBe(t.build().id);
  });

  it("finds a template by id", () => {
    expect(findTemplatePreset(TEMPLATE_PRESETS[0]!.id)).toBe(TEMPLATE_PRESETS[0]);
    expect(findTemplatePreset("missing")).toBeUndefined();
  });

  it("has unique icon codes", () => {
    const codes = BUILTIN_ICONS.map((i) => i.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
