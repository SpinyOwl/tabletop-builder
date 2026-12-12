import type { Node } from "@ttb/core";
import type { I18n } from "../i18n/context";

/** What a layer is, in words: its type, and for a dieline whether it folds or cuts. */
export function nodeTypeLabel(node: Node, t: I18n["t"]): string {
  return node.type === "dieline" ? t(`dieline.${node.kind}`) : t(`node.${node.type}`);
}

/** A layer's own name, or what it is when it has none. */
export function layerLabel(node: Node, t: I18n["t"]): string {
  return node.name || nodeTypeLabel(node, t);
}
