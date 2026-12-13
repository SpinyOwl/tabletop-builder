import type { Template } from "../model/template";
import type { Shape } from "../model/shape";
import { createTemplate, createGroup, createNode } from "../model/factory";
import type { GroupNode, Node } from "../model/node";
import { outlinePath } from "../outline";
import type { TemplatePreset } from "./templates";
import { ACCENT, background, text } from "./presetNodes";

const BLEED = 2;
/** Hex points grow by bleed / cos 30° (~1.15 × bleed): the fill reaches a bit past the bleed box. */
const FILL_REACH = BLEED * 1.2;
const WOUNDED = "#8a2a22";

/** One token preset: its trim size and outline. */
interface TokenSpec {
  id: string;
  name: { ru: string; en: string };
  width: number;
  height: number;
  shape: Shape;
}

const ROUND: Shape = { kind: "ellipse" };
const HEX: Shape = { kind: "hex", orientation: "pointy" };
const SQUARE: Shape = { kind: "rect" };
/** Across the flats of a pointy hex 30 mm tall. */
const HEX_30_FLATS = Math.round(30 * Math.cos(Math.PI / 6) * 10) / 10;

const round = (d: number, id = `token-round-${d}`): TokenSpec => ({
  id,
  name: { ru: `Круглый жетон ⌀${d}`, en: `Round token ⌀${d}` },
  width: d,
  height: d,
  shape: ROUND,
});

const counter = (side: number, label: string): TokenSpec => ({
  id: `token-counter-${label}`,
  name: { ru: `Квадратный каунтер ${label}`, en: `Square counter ${label}` },
  width: side,
  height: side,
  shape: SQUARE,
});

const SPECS: readonly TokenSpec[] = [
  round(25, "token"),
  round(16),
  round(32),
  round(38),
  {
    id: "token-hex-30",
    name: { ru: "Гекс-жетон 30", en: "Hex token 30" },
    width: HEX_30_FLATS,
    height: 30,
    shape: HEX,
  },
  counter(12.7, "½″"),
  counter(16, "16"),
];

/** Fill under the bleed, a ring inside the outline and the bound name in the middle. */
function tokenSide(spec: TokenSpec, fill: string, name: string, extra: Node[] = []): GroupNode {
  const { width: w, height: h } = spec;
  const inset = Math.min(w, h) * 0.08;
  // An outline layer: it follows the token when its shape or size changes.
  const ring = createNode({
    type: "path",
    name: "Ring",
    d: outlinePath({ ...spec, radius: 0 }, -inset),
    outline: { offset: -inset },
    style: { stroke: "#fff", strokeWidth: 0.5 },
  });
  const label = text("Name", "{{Name}}", [inset * 2, h * 0.3, w - inset * 4, h * 0.4], {
    size: Math.max(2, Math.min(w, h) * 0.16),
    weight: 700,
    fill: "#fff",
    align: "center",
    valign: "middle",
  });
  return createGroup([background(w, h, fill, FILL_REACH), ring, label, ...extra], name);
}

function buildToken(spec: TokenSpec, back?: GroupNode): Template {
  return createTemplate("token", {
    name: "Token",
    width: spec.width,
    height: spec.height,
    radius: 0,
    bleed: BLEED,
    safe: Math.min(spec.width, spec.height) * 0.1,
    shape: spec.shape,
    face: tokenSide(spec, ACCENT, "Face"),
    ...(back ? { back } : {}),
  });
}

/** Round token whose back is its "wounded" side: dark red with a heart mark. */
function woundedBack(spec: TokenSpec): GroupNode {
  const { width: w, height: h } = spec;
  const mark = text(
    "Wounded",
    ":heart:",
    [w * 0.35, h * 0.68, w * 0.3, h * 0.18],
    {
      size: h * 0.14,
      fill: "#fff",
      align: "center",
      valign: "middle",
    },
    "none",
  );
  return tokenSide(spec, WOUNDED, "Back", [mark]);
}

const DOUBLE_SIDED = round(25, "token-double");

/** Token presets: shapes and sizes common in board games, names bound to {{Name}}. */
export const TOKEN_PRESETS: readonly TemplatePreset[] = [
  ...SPECS.map((spec) => ({
    id: spec.id,
    kind: "token" as const,
    name: spec.name,
    build: () => buildToken(spec),
  })),
  {
    id: DOUBLE_SIDED.id,
    kind: "token",
    name: { ru: "Двусторонний жетон (ранен)", en: "Double-sided token (wounded)" },
    build: () => buildToken(DOUBLE_SIDED, woundedBack(DOUBLE_SIDED)),
  },
];
