import {
  figureShape,
  findParent,
  fitShapeInto,
  fitTemplateToShape,
  pathToCustomShape,
  SVG_SHAPE_TAGS,
  svgElementPathData,
  type CustomShape,
  type Node,
  type Project,
  type Shape,
  type Template,
} from "@ttb/core";
import type { Platform } from "@ttb/platform";
import { getTemplate } from "../commands";
import { useShapeEditor } from "./shapeStore";

type Update = (recipe: (draft: Project) => void) => void;

/** Bigger SVG files are not outlines a template could use. */
const MAX_SVG_BYTES = 2 * 1024 * 1024;
/** Elements whose shapes are only referenced (clips, masks, symbols), never drawn where they stand. */
const UNDRAWN_CONTAINERS = "defs, clipPath, mask, symbol, marker, pattern";

interface Size {
  width: number;
  height: number;
}

/**
 * Puts a shape on a template in a draft: a custom one becomes the trim box,
 * a preset keeps the size. While a layer's outline is edited it goes there.
 */
function putShape(template: Template, shape: Shape, size?: Size): void {
  const plyId = useShapeEditor.getState().ply;
  const ply = plyId ? template.plies.find((p) => p.id === plyId) : undefined;
  if (ply) {
    ply.shape = structuredClone(shape);
    return;
  }
  template.shape = structuredClone(shape);
  if (size) Object.assign(template, size);
  if (shape.kind === "custom") {
    template.radius = 0;
    fitTemplateToShape(template);
  }
}

/** Sets a template's shape: a custom one becomes the trim box, a preset keeps the size. */
export function applyShape(update: Update, templateId: string, shape: Shape, size?: Size): void {
  update((d) => putShape(getTemplate(d, templateId)!, shape, size));
}

/** Copies another template's outline (its size too, when the outline is custom), as one undo step. */
export function copyShapeFrom(update: Update, target: string, source: Template): void {
  const isCustom = source.shape.kind === "custom";
  update((d) => {
    const template = getTemplate(d, target)!;
    if (!isCustom) template.radius = source.radius;
    putShape(
      template,
      source.shape,
      isCustom ? { width: source.width, height: source.height } : undefined,
    );
  });
}

/** Groups a node sits in, outermost first, below the side's root. */
export function ancestorsOf(root: Node, id: string): Node[] {
  const chain: Node[] = [];
  for (let at = findParent(root, id)?.parent; at && at !== root;) {
    chain.unshift(at);
    at = findParent(root, at.id)?.parent;
  }
  return chain;
}

/** A figure on the face becomes the template's outline; the art moves with it. */
export function shapeFromFigure(update: Update, template: Template, node: Node): boolean {
  const shape = figureShape(node, ancestorsOf(template.face, node.id));
  if (!shape) return false;
  applyShape(update, template.id, shape);
  return true;
}

/** The closed shapes of an SVG document as one outline, or undefined if it has none. */
export function svgToShape(text: string): CustomShape | undefined {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) return undefined;
  const paths = [...doc.querySelectorAll(SVG_SHAPE_TAGS.join(","))]
    .filter((el) => !el.closest(UNDRAWN_CONTAINERS))
    .map((el) => svgElementPathData(el.localName, (name) => el.getAttribute(name)));
  return pathToCustomShape(paths.filter(Boolean).join(" "));
}

/**
 * Lets the user pick an SVG file and makes its shapes the outline, scaled into
 * the template's current size. False when cancelled or nothing usable was found.
 */
export async function importSvgShape(
  platform: Platform,
  update: Update,
  template: Template,
): Promise<boolean> {
  const [file] = await platform.files.pick({ accept: [".svg", "image/svg+xml"] });
  if (!file || file.data.byteLength > MAX_SVG_BYTES) return false;
  const shape = svgToShape(new TextDecoder().decode(file.data));
  if (!shape) return false;
  applyShape(update, template.id, fitShapeInto(shape, template));
  return true;
}
