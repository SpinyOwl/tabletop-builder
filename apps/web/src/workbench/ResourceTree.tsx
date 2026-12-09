import { useMemo, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  buildResourceTree,
  findUsages,
  type Project,
  type ResourceRef,
  type TreeNode,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS, resourceTabAt, resourceTabPath } from "../resources/resourceTabs";
import { Toast } from "../ui/Toast";
import { Tree } from "../ui/Tree";
import { TreeMenu, type MenuCommands } from "./TreeMenu";
import { useResourceActions } from "./useResourceActions";
import { useTabs } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";

const OPEN_BY_DEFAULT = ["category:decks", "category:components"];
const DUPLICABLE = new Set(["component", "deck", "table", "asset", "printProfile"]);

/** Tab path of the editor for a resource, for the kinds that have one. */
function pathOf(ref: ResourceRef): string | undefined {
  if (ref.kind === "component") return `c/${ref.id}`;
  return resourceTabPath(ref.kind);
}

/** Tab path of a category edited as a whole on a resource tab. */
function categoryTabPath(category: string | undefined): string | undefined {
  const tab = RESOURCE_TABS.find((name) => name === category);
  return tab && `resources/${tab}`;
}

/** Tree key of what the work area shows: a component, or a resource tab's category. */
function activeKeyOf(pathname: string): string | undefined {
  const path = pathname.replace(/^\/p\/[^/]+\/?/, "");
  const id = /^c\/([^/]+)/.exec(path)?.[1];
  if (id) return `component:${id}`;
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
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const [expanded, setExpanded] = useStoredSet(`tree.${project.id}`, OPEN_BY_DEFAULT);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [renaming, setRenaming] = useState<string | undefined>();
  const actions = useResourceActions(project);

  const open = (node: TreeNode, pin = false) => {
    const path = node.ref ? pathOf(node.ref) : categoryTabPath(node.category);
    if (path === undefined) {
      if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
      return;
    }
    useTabs.getState().open(path, pin);
    void navigate(`/p/${project.id}/${path}`);
  };

  const commandsFor = (node: TreeNode, ref: ResourceRef): MenuCommands => ({
    open: pathOf(ref) === undefined ? undefined : () => open(node),
    rename: () => setRenaming(node.key),
    duplicate: DUPLICABLE.has(ref.kind) ? () => actions.duplicate(ref) : undefined,
    usages: () => findUsages(project, ref),
    copyReference: () => actions.copyReference(ref),
    remove: () => actions.remove(ref, node.label),
    show: (target) => {
      const found = findNode(nodes, target);
      if (found) open(found);
    },
    labelOf: (target) => findNode(nodes, target)?.label ?? target.id,
  });

  const onRowKey = (e: KeyboardEvent, node: TreeNode) => {
    if (!node.ref) return;
    if (e.key === "F2") setRenaming(node.key);
    else if (e.key === "Delete") actions.remove(node.ref, node.label);
    else return;
    e.preventDefault();
  };

  const finishRename = (node: TreeNode, name: string | undefined) => {
    if (node.ref && name !== undefined) actions.rename(node.ref, name);
    setRenaming(undefined);
  };

  return (
    <>
      <Tree
        label={t("workbench.explorer")}
        nodes={nodes}
        expanded={expanded}
        onToggle={setExpanded}
        activeKey={activeKeyOf(pathname)}
        onOpen={(node) => open(node)}
        onPin={(node) => open(node, true)}
        onRowKey={onRowKey}
        onMenu={(node, at) => node.ref && setMenu({ node, at })}
        renderRow={(node) =>
          node.key === renaming ? (
            <RenameInput node={node} onDone={(name) => finishRename(node, name)} />
          ) : (
            <ResourceRow node={node} />
          )
        }
      />
      {menu?.node.ref && (
        <TreeMenu
          node={menu.node}
          at={menu.at}
          commands={commandsFor(menu.node, menu.node.ref)}
          onClose={() => setMenu(null)}
        />
      )}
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

function ResourceRow({ node }: { node: TreeNode }) {
  const { t } = useI18n();
  if (!node.category) return <span className="tree-label">{node.label}</span>;
  const count = node.children.length;
  return (
    <>
      <span className={count ? "tree-label" : "tree-label muted"}>
        {t(`tree.${node.category}`)}
      </span>
      <span className="tree-count mono muted">{count || ""}</span>
    </>
  );
}
