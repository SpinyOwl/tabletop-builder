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
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { RESOURCE_TABS, resourceTabAt } from "../resources/resourceTabs";
import { Icon } from "../ui/Icon";
import { Toast } from "../ui/Toast";
import { Tree } from "../ui/Tree";
import { TreeHeader } from "./TreeHeader";
import { TreeMenu, type MenuCommands } from "./TreeMenu";
import { useResourceActions } from "./useResourceActions";
import { useMenuAdds, useTokenSetIds } from "./useMenuAdds";
import { categoriesByKey, useTreeDrag } from "./useTreeDrag";
import { editorPath, resourceAt } from "./tabs";
import { useTabs } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";
import { CATEGORY_ICONS, FOLDER_ICON, RESOURCE_ICONS, TOKEN_SET_ICON } from "./treeIcons";

const OPEN_BY_DEFAULT = ["category:decks", "category:components"];
const DUPLICABLE = new Set(["component", "deck", "table", "asset", "printProfile"]);

/** Tab path of a category edited as a whole on a resource tab. */
function categoryTabPath(category: string | undefined): string | undefined {
  const tab = RESOURCE_TABS.find((name) => name === category);
  return tab && `resources/${tab}`;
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
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const tokenSets = useTokenSetIds(project);
  const [expanded, setExpanded, collapseAll] = useStoredSet(`tree.${project.id}`, OPEN_BY_DEFAULT);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [renaming, setRenaming] = useState<string | undefined>();
  const actions = useResourceActions(project);
  const { addVariant, addTokenSet } = useMenuAdds(project, actions);
  const categories = useMemo(() => categoriesByKey(nodes), [nodes]);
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
    const path = node.ref ? editorPath(node.ref) : categoryTabPath(node.category);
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
    if (folder === undefined) return { newFolder: () => newFolder(node) };
    return {
      newFolder: () => newFolder(node),
      rename: () => setRenaming(node.key),
      remove: () => actions.folders.remove(folder, node.label),
    };
  };

  const resourceCommands = (node: TreeNode, ref: ResourceRef): MenuCommands => ({
    open: editorPath(ref) === undefined ? undefined : () => open(node),
    rename: () => setRenaming(node.key),
    duplicate: DUPLICABLE.has(ref.kind) ? () => actions.duplicate(ref) : undefined,
    variant: ref.kind === "component" ? () => addVariant(ref.id, node.label) : undefined,
    tokenSet: ref.kind === "table" ? () => addTokenSet(ref.id, node.label) : undefined,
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
    const commands = commandsFor(node);
    const action = pressedAction(
      e.nativeEvent,
      ["tree.rename", "tree.remove"],
      useKeymap.getState().overrides,
    );
    const command = action === "tree.rename" ? commands.rename : action && commands.remove;
    if (!command) return;
    e.preventDefault();
    command();
  };

  const finishRename = (node: TreeNode, name: string | undefined) => {
    setRenaming(undefined);
    if (name === undefined) return;
    if (node.ref) actions.rename(node.ref, name);
    else if (node.folder) actions.folders.rename(node.folder, name);
  };

  return (
    <>
      <TreeHeader project={project} onCollapseAll={collapseAll} />
      <Tree
        label={t("workbench.explorer")}
        nodes={nodes}
        expanded={expanded}
        onToggle={setExpanded}
        activeKey={activeKeyOf(pathname)}
        onOpen={(node) => open(node)}
        onPin={(node) => open(node, true)}
        onRowKey={onRowKey}
        onMenu={(node, at) => setMenu({ node, at })}
        rowProps={dragProps}
        renderRow={(node) =>
          node.key === renaming ? (
            <RenameInput node={node} onDone={(name) => finishRename(node, name)} />
          ) : (
            <ResourceRow node={node} tokenSets={tokenSets} />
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

/** Resources in a subtree, not counting folders. */
/** Resources under a row: folders' contents and components' variants, not deck links. */
function countResources(node: TreeNode): number {
  return node.children.reduce((n, c) => {
    if (c.folder) return n + countResources(c);
    return n + 1 + (c.ref?.kind === "component" ? countResources(c) : 0);
  }, 0);
}

/** A deck's linked template or table: its key ends with the role. */
function deckRole(node: TreeNode): "template" | "table" | undefined {
  const role = /^deck:[^/]+\/(template|table)$/.exec(node.key)?.[1];
  return role === "template" || role === "table" ? role : undefined;
}

/** A deck whose template is a token shows the token icon. */
function refIcon(ref: ResourceRef, tokenSets: ReadonlySet<string>) {
  return ref.kind === "deck" && tokenSets.has(ref.id) ? TOKEN_SET_ICON : RESOURCE_ICONS[ref.kind];
}

function ResourceRow({ node, tokenSets }: { node: TreeNode; tokenSets: ReadonlySet<string> }) {
  const { t } = useI18n();
  if (node.folder) return <RowLabel icon={FOLDER_ICON} label={node.label} />;
  if (node.ref) {
    const role = deckRole(node);
    return (
      <RowLabel icon={refIcon(node.ref, tokenSets)} label={node.label}>
        {role && <span className="tree-role">{t(`tree.role.${role}`)}</span>}
      </RowLabel>
    );
  }
  if (!node.category) return <span className="tree-label">{node.label}</span>;
  const count = countResources(node);
  return (
    <RowLabel
      icon={CATEGORY_ICONS[node.category]}
      label={t(`tree.${node.category}`)}
      empty={!count}
    >
      {count > 0 && <span className="tree-count">{count}</span>}
    </RowLabel>
  );
}

interface RowLabelProps {
  icon: Parameters<typeof Icon>[0]["of"];
  label: string;
  empty?: boolean;
  children?: React.ReactNode;
}

/** Kind icon, name and an optional trailing note (count or role). */
function RowLabel({ icon, label, empty = false, children }: RowLabelProps) {
  return (
    <>
      <span className="tree-icon">
        <Icon of={icon} size={14} />
      </span>
      <span className={empty ? "tree-label tree-empty" : "tree-label"}>{label}</span>
      {children}
    </>
  );
}
