import { useMemo, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  findUsages,
  TREE_SECTIONS,
  type Project,
  type ResourceRef,
  type TreeNode,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { resourceTabAt } from "../resources/resourceTabs";
import { Toast } from "../ui/Toast";
import { Tree } from "../ui/Tree";
import { TreeHeader } from "./TreeHeader";
import { TreeMenu, type MenuCommands } from "./TreeMenu";
import { useResourceActions } from "./useResourceActions";
import { useMenuAdds } from "./useMenuAdds";
import { ResourceRow } from "./ResourceRow";
import { useTreeView } from "./useTreeView";
import { categoriesByKey, useTreeDrag } from "./useTreeDrag";
import { categoryTabPath, editorPath, resourceAt } from "./tabs";
import { useTabs } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";
import { useSectionAdds } from "./useSectionAdds";
import { useOpenSource } from "./useSourceCommand";
import { useTreeUploads } from "./useTreeUploads";

const OPEN_BY_DEFAULT = TREE_SECTIONS.map(({ section }) => `section:${section}`);
const DUPLICABLE = new Set(["template", "deck", "table", "asset", "printProfile"]);

/** Tab a row opens: its resource's editor or its category's tab; none for sections. */
function tabPathOf(node: TreeNode): string | undefined {
  if (node.ref) return editorPath(node.ref);
  return node.section ? undefined : categoryTabPath(node.category);
}

/** Tree key of what the work area shows: a resource, or a resource tab's category. */
function activeKeyOf(pathname: string): string | undefined {
  const path = pathname.replace(/^\/p\/[^/]+\/?/, "");
  const ref = resourceAt(path);
  if (ref) return `${ref.kind}:${ref.id}`;
  const tab = resourceTabAt(path);
  return tab && `category:${tab}`;
}

function findNode(nodes: readonly TreeNode[], ref: ResourceRef): TreeNode | undefined {
  for (const node of nodes) {
    if (node.ref?.kind === ref.kind && node.ref.id === ref.id) return node;
    const inner = findNode(node.children, ref);
    if (inner) return inner;
  }
  return undefined;
}

interface Menu {
  node: TreeNode;
  at: { x: number; y: number };
}

/** The project's resources by category; a click opens the resource's editor. */
export function ResourceTree({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [expanded, setExpanded, collapseAll] = useStoredSet(`tree.${project.id}`, OPEN_BY_DEFAULT);
  const { nodes, look } = useTreeView(project);
  const categories = useMemo(() => categoriesByKey(nodes), [nodes]);
  const uploads = useTreeUploads(categories, (key) => setExpanded(key, true));
  const adds = useSectionAdds(project, uploads.revealAssets);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [renaming, setRenaming] = useState<string | undefined>();
  const actions = useResourceActions(project);
  const openSource = useOpenSource(project);
  const { addVariant, addTokenSet } = useMenuAdds(project, actions);
  const dragProps = useTreeDrag(categories, (dragged, target) => {
    actions.folders.move(dragged, target.folder);
    setExpanded(target.key, true);
  });

  const newFolder = (node: TreeNode) => {
    const category = categories.get(node.key);
    if (!category) return;
    const id = actions.folders.add(category, node.folder);
    setExpanded(node.key, true);
    setRenaming(`folder:${id}`);
  };

  const open = (node: TreeNode, pin = false) => {
    const path = tabPathOf(node);
    if (path === undefined) {
      if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
      return;
    }
    useTabs.getState().open(path, pin);
    void navigate(`/p/${project.id}/${path}`);
  };

  const commandsFor = (node: TreeNode): MenuCommands => {
    if (node.ref) return resourceCommands(node, node.ref);
    const folder = node.folder;
    const common = { ...uploads.commandsFor(node), newFolder: () => newFolder(node) };
    if (folder === undefined) return common;
    return {
      ...common,
      rename: () => setRenaming(node.key),
      remove: () => actions.folders.remove(folder, node.label),
    };
  };

  const resourceCommands = (node: TreeNode, ref: ResourceRef): MenuCommands => {
    const hasEditor = editorPath(ref) !== undefined;
    return {
      open: hasEditor ? () => open(node) : undefined,
      source: hasEditor ? () => openSource(ref) : undefined,
      rename: () => setRenaming(node.key),
      duplicate: DUPLICABLE.has(ref.kind) ? () => actions.duplicate(ref) : undefined,
      variant: ref.kind === "template" ? () => addVariant(ref.id, node.label) : undefined,
      tokenSet: ref.kind === "table" ? () => addTokenSet(ref.id, node.label) : undefined,
      usages: () => findUsages(project, ref),
      copyReference: () => actions.copyReference(ref),
      remove: () => actions.remove(ref, node.label),
      show: (target) => {
        const found = findNode(nodes, target);
        if (found) open(found);
      },
      labelOf: (target) => findNode(nodes, target)?.label ?? target.id,
    };
  };

  const finishRename = (node: TreeNode, name: string | undefined) => {
    setRenaming(undefined);
    if (name === undefined) return;
    if (node.ref) actions.rename(node.ref, name);
    else if (node.folder) actions.folders.rename(node.folder, name);
  };

  return (
    <>
      <TreeHeader project={project} adds={adds.all} onCollapseAll={collapseAll} />
      <Tree
        label={t("workbench.explorer")}
        nodes={nodes}
        expanded={expanded}
        onToggle={setExpanded}
        activeKey={activeKeyOf(pathname)}
        onOpen={(node) => open(node)}
        onPin={(node) => open(node, true)}
        onRowKey={(e, node) => runRowKey(e, commandsFor(node))}
        onMenu={(node, at) => setMenu({ node, at })}
        rowProps={dragProps}
        renderRow={(node) =>
          node.key === renaming ? (
            <RenameInput node={node} onDone={(name) => finishRename(node, name)} />
          ) : (
            <ResourceRow node={node} look={look} adds={adds.items} />
          )
        }
      />
      {menu && (
        <TreeMenu
          node={menu.node}
          at={menu.at}
          commands={commandsFor(menu.node)}
          onClose={() => setMenu(null)}
        />
      )}
      {adds.dialog}
      {actions.notice && (
        <Toast
          message={actions.notice.message}
          action={actions.notice.action}
          onDone={actions.clearNotice}
        />
      )}
    </>
  );
}

/** F2 and Delete (or the chosen keys) on a row run its rename and delete commands. */
function runRowKey(e: KeyboardEvent, commands: MenuCommands) {
  const action = pressedAction(
    e.nativeEvent,
    ["tree.rename", "tree.remove"],
    useKeymap.getState().overrides,
  );
  const command = action === "tree.rename" ? commands.rename : action && commands.remove;
  if (!command) return;
  e.preventDefault();
  command();
}

/** Inline name editor: Enter or leaving saves, Escape cancels. */
function RenameInput({ node, onDone }: { node: TreeNode; onDone(name?: string): void }) {
  const { t } = useI18n();
  const initial = node.ref?.kind === "icon" ? node.ref.id : node.label;
  return (
    <input
      className="tree-rename"
      aria-label={t("tree.newName")}
      defaultValue={initial}
      autoFocus
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") onDone(e.currentTarget.value);
        if (e.key === "Escape") onDone();
      }}
      onBlur={(e) => onDone(e.currentTarget.value)}
    />
  );
}
