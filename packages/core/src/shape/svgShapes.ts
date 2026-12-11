/** SVG elements whose geometry an imported file can give to a template's shape. */
export const SVG_SHAPE_TAGS = ["path", "rect", "circle", "ellipse", "polygon"] as const;

type Attr = (name: string) => string | null;

const num = (get: Attr, name: string) => {
  const v = Number.parseFloat(get(name) ?? "");
  return Number.isFinite(v) ? v : 0;
};

/** An ellipse as two arcs (the path parser turns arcs into curves). */
function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  if (rx <= 0 || ry <= 0) return "";
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}

function rectPath(get: Attr): string {
  const [x, y, w, h] = ["x", "y", "width", "height"].map((n) => num(get, n)) as [
    number,
    number,
    number,
    number,
  ];
  return w > 0 && h > 0 ? `M${x} ${y}H${x + w}V${y + h}H${x}Z` : "";
}

function polygonPath(points: string): string {
  const values = points
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (values.length < 6 || values.some((v) => !Number.isFinite(v))) return "";
  const pairs = [];
  for (let i = 0; i + 1 < values.length; i += 2) pairs.push(`${values[i]} ${values[i + 1]}`);
  return `M${pairs.join("L")}Z`;
}

/**
 * Path data of one SVG shape element, read through an attribute getter;
 * empty for anything that has no area. Transforms are not applied.
 */
export function svgElementPathData(tag: string, get: Attr): string {
  switch (tag) {
    case "path":
      return get("d") ?? "";
    case "rect":
      return rectPath(get);
    case "circle":
      return ellipsePath(num(get, "cx"), num(get, "cy"), num(get, "r"), num(get, "r"));
    case "ellipse":
      return ellipsePath(num(get, "cx"), num(get, "cy"), num(get, "rx"), num(get, "ry"));
    case "polygon":
      return polygonPath(get("points") ?? "");
    default:
      return "";
  }
}
