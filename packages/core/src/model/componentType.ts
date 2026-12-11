import type { Component, ComponentKind } from "./component";
import type { Node } from "./node";
import { walk } from "./tree";

/** What a component is to a person: its kind, or a narrower type its content shows. */
export type ComponentType = ComponentKind | "standee" | "track" | "htmlCard";

/** Whether any node on either side of the component matches. */
function hasNode(component: Component, test: (n: Node) => boolean): boolean {
  let found = false;
  const visit = (n: Node) => {
    if (found) return false;
    found = test(n);
    return !found;
  };
  walk(component.face, visit);
  if (component.back) walk(component.back, visit);
  return found;
}

const isType = (type: Node["type"]) => (n: Node) => n.type === type;
const isFold = (n: Node) => n.type === "dieline" && n.kind === "fold";

/**
 * A folded token stands up (standee), a board with a track and no grid is a
 * track, a card laid out in HTML is an HTML card; otherwise the kind itself.
 */
export function componentType(component: Component): ComponentType {
  switch (component.kind) {
    case "token":
      return hasNode(component, isFold) ? "standee" : "token";
    case "board":
      return hasNode(component, isType("track")) && !hasNode(component, isType("grid"))
        ? "track"
        : "board";
    case "card":
      return hasNode(component, isType("html")) ? "htmlCard" : "card";
    default:
      return component.kind;
  }
}
