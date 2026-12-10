import type { ChildNode, Element, ParentNode } from "domhandler";

export function removeAttribute(el: Element, name: string): void {
  el.attribs = Object.fromEntries(Object.entries(el.attribs).filter(([key]) => key !== name));
}

/** Sets parent and sibling links after the children array changed. */
export function relink(parent: ParentNode): void {
  parent.children.forEach((node, i) => {
    node.parent = parent;
    node.prev = parent.children[i - 1] ?? null;
    node.next = parent.children[i + 1] ?? null;
  });
}

export function replaceChild(parent: ParentNode, child: ChildNode, replacement: ChildNode[]): void {
  parent.children.splice(parent.children.indexOf(child), 1, ...replacement);
  relink(parent);
}
