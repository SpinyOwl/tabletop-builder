import { describe, expect, it } from "vitest";
import { createNode } from "@ttb/core";
import { bindingLabel } from "./bindingLabel";

const at = { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 };
const plain = () => createNode({ type: "rect", transform: at, w: 10, h: 10 });

describe("bindingLabel", () => {
  it("is null for a node that reads no data", () => {
    expect(bindingLabel(plain())).toBeNull();
  });

  it("names the first template placeholder", () => {
    const n = plain();
    n.bind = { "style.fill": { kind: "template", template: "{{ Colour }}-{{Cost}}" } };
    expect(bindingLabel(n)).toBe("Colour");
  });

  it("names a lookup table and a condition field", () => {
    const n = plain();
    n.bind = { "style.fill": { kind: "lookup", table: "factions", key: "{{f}}", column: "c" } };
    expect(bindingLabel(n)).toBe("factions");
    n.bind = {
      visible: { kind: "when", combine: "and", conditions: [{ field: "Rare", op: "notEmpty" }] },
    };
    expect(bindingLabel(n)).toBe("Rare");
  });

  it("is empty when bound only by an expression", () => {
    const n = plain();
    n.bind = { visible: { kind: "expr", expr: "cost > 0" } };
    expect(bindingLabel(n)).toBe("");
  });

  it("names a field run inside text", () => {
    const n = createNode({ type: "text", transform: at, box: { w: 10, h: 5, fit: "shrink" } });
    n.content = [{ t: "field", name: "Name" }];
    expect(bindingLabel(n)).toBe("Name");
  });
});
