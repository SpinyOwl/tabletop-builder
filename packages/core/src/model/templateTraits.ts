import type { Component } from "./component";
import type { Node } from "./node";
import { walk } from "./tree";

/** The outline a template is cut to, as the tree draws it. */
export type TemplateShape = "portrait" | "landscape" | "round" | "hex" | "outline";

/** What a template's content makes it able to do, shown as badges. */
export type TemplateFeature = "html" | "grid" | "track" | "dial" | "slider" | "fold";

/** Badge order in the tree and overview. */
export const TEMPLATE_FEATURES: readonly TemplateFeature[] = [
  "html",
  "grid",
  "track",
  "dial",
  "slider",
  "fold",
];

/** A template as a person sees it: its outline and what its content does. */
export interface TemplateTraits {
  shape: TemplateShape;
  features: TemplateFeature[];
}

function templateShape(template: Component): TemplateShape {
  switch (template.shape.kind) {
    case "ellipse":
      return "round";
    case "hex":
      return "hex";
    case "path":
      return "outline";
    case "rect":
      return template.width > template.height ? "landscape" : "portrait";
  }
}

/** Every node on both sides of the template. */
function nodesOf(template: Component): Node[] {
  const nodes: Node[] = [];
  walk(template.face, (n) => void nodes.push(n));
  if (template.back) walk(template.back, (n) => void nodes.push(n));
  return nodes;
}

const NODE_FEATURES: Record<Exclude<TemplateFeature, "dial" | "slider">, (n: Node) => boolean> = {
  html: (n) => n.type === "html",
  grid: (n) => n.type === "grid",
  track: (n) => n.type === "track",
  fold: (n) => n.type === "dieline" && n.kind === "fold",
};

function hasFeature(template: Component, nodes: readonly Node[], feature: TemplateFeature) {
  if (feature === "dial") return template.joints.some((j) => j.type === "rotate");
  if (feature === "slider") return template.joints.some((j) => j.type === "slide");
  return nodes.some(NODE_FEATURES[feature]);
}

/** A template's outline and features, read from its shape, size and content. */
export function templateTraits(template: Component): TemplateTraits {
  const nodes = nodesOf(template);
  return {
    shape: templateShape(template),
    features: TEMPLATE_FEATURES.filter((f) => hasFeature(template, nodes, f)),
  };
}
