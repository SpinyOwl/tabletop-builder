import { useRef, useState, type DragEvent, type LiHTMLAttributes } from "react";
import type { ResourceCategory, TreeNode } from "@ttb/core";

/** Category of every row, by key: drags never leave their category. */
export function categoriesByKey(nodes: readonly TreeNode[]): Map<string, ResourceCategory> {
  const map = new Map<string, ResourceCategory>();
  const walk = (list: readonly TreeNode[], category: ResourceCategory) => {
    for (const node of list) {
      // A section row holds its main category's items and other category rows.
      const own = node.ref || node.folder !== undefined ? category : (node.category ?? category);
      map.set(node.key, own);
      walk(node.children, own);
    }
  };
  for (const root of nodes) if (root.category) walk([root], root.category);
  return map;
}

/** Resources and folders can be dragged; deck links (keys with "/") cannot. */
const isDraggable = (node: TreeNode) =>
  node.folder !== undefined || (node.ref !== undefined && !node.key.includes("/"));
const isDropTarget = (node: TreeNode) => node.folder !== undefined || node.category !== undefined;

/** Drag rows into folders or back to their category root. */
export function useTreeDrag(
  categories: ReadonlyMap<string, ResourceCategory>,
  onMove: (dragged: TreeNode, target: TreeNode) => void,
) {
  const dragged = useRef<TreeNode | null>(null);
  const [over, setOver] = useState<string | undefined>();

  const accepts = (target: TreeNode) => {
    const source = dragged.current;
    return (
      source !== null &&
      source.key !== target.key &&
      isDropTarget(target) &&
      categories.get(source.key) === categories.get(target.key)
    );
  };
  const end = () => {
    dragged.current = null;
    setOver(undefined);
  };

  return (node: TreeNode): LiHTMLAttributes<HTMLLIElement> => ({
    draggable: isDraggable(node),
    className: over === node.key ? "drop-target" : undefined,
    onDragStart: (e: DragEvent) => {
      dragged.current = node;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", node.key);
    },
    onDragOver: (e: DragEvent) => {
      if (!accepts(node)) return;
      e.preventDefault();
      setOver(node.key);
    },
    onDragLeave: () => setOver((key) => (key === node.key ? undefined : key)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (accepts(node) && dragged.current) onMove(dragged.current, node);
      end();
    },
    onDragEnd: end,
  });
}
