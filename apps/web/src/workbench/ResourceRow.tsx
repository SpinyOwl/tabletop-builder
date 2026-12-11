import type { ComponentType, ResourceRef, TreeNode } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import {
  CATEGORY_ICONS,
  COMPONENT_TYPE_ICONS,
  FOLDER_ICON,
  RESOURCE_ICONS,
  TOKEN_SET_ICON,
} from "./treeIcons";

/** What a row needs from the project beyond its node to pick its icon and note. */
export interface RowLook {
  /** Decks whose template is a token. */
  tokenSets: ReadonlySet<string>;
  componentTypes: ReadonlyMap<string, ComponentType>;
  /** Off when components are grouped by type: the group row already names it. */
  typeNotes: boolean;
}

/** Resources under a row: contents of folders and type groups, variants, not deck links. */
function countResources(node: TreeNode): number {
  return node.children.reduce((n, c) => {
    if (c.folder || c.componentType) return n + countResources(c);
    return n + 1 + (c.ref?.kind === "component" ? countResources(c) : 0);
  }, 0);
}

/** A deck's linked template or table: its key ends with the role. */
function deckRole(node: TreeNode): "template" | "table" | undefined {
  const role = /^deck:[^/]+\/(template|table)$/.exec(node.key)?.[1];
  return role === "template" || role === "table" ? role : undefined;
}

function componentType(ref: ResourceRef, look: RowLook): ComponentType | undefined {
  return ref.kind === "component" ? look.componentTypes.get(ref.id) : undefined;
}

/** A component shows its type's icon; a deck whose template is a token, the token icon. */
function refIcon(ref: ResourceRef, look: RowLook) {
  const type = componentType(ref, look);
  if (type) return COMPONENT_TYPE_ICONS[type];
  return ref.kind === "deck" && look.tokenSets.has(ref.id)
    ? TOKEN_SET_ICON
    : RESOURCE_ICONS[ref.kind];
}

export function ResourceRow({ node, look }: { node: TreeNode; look: RowLook }) {
  const { t } = useI18n();
  if (node.folder) return <RowLabel icon={FOLDER_ICON} label={node.label} />;
  if (node.ref) return <RefRow node={node} resource={node.ref} look={look} />;
  if (node.componentType) {
    const count = countResources(node);
    return (
      <RowLabel
        icon={COMPONENT_TYPE_ICONS[node.componentType]}
        label={t(`kind.${node.componentType}`)}
      >
        <span className="tree-count">{count}</span>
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

/**
 * A resource row. A component names its type in the tooltip and, where the
 * tree is wide enough, in a quiet note; a deck link names its role instead.
 */
function RefRow({
  node,
  resource,
  look,
}: {
  node: TreeNode;
  resource: ResourceRef;
  look: RowLook;
}) {
  const { t } = useI18n();
  const role = deckRole(node);
  const type = componentType(resource, look);
  const typeName = type && t(`kind.${type}`);
  return (
    <RowLabel icon={refIcon(resource, look)} label={node.label} hint={typeName}>
      {role ? (
        <span className="tree-role">{t(`tree.role.${role}`)}</span>
      ) : (
        typeName &&
        look.typeNotes && (
          <span className="tree-type" aria-hidden="true">
            {typeName}
          </span>
        )
      )}
    </RowLabel>
  );
}

interface RowLabelProps {
  icon: Parameters<typeof Icon>[0]["of"];
  label: string;
  /** Kind of resource, shown on hover over the icon and the name. */
  hint?: string | undefined;
  empty?: boolean;
  children?: React.ReactNode;
}

/** Kind icon, name and an optional trailing note (count, role or kind). */
function RowLabel({ icon, label, hint, empty = false, children }: RowLabelProps) {
  return (
    <>
      <span className="tree-icon" title={hint}>
        <Icon of={icon} size={14} />
      </span>
      <span
        className={empty ? "tree-label tree-empty" : "tree-label"}
        title={hint && `${label} · ${hint}`}
      >
        {label}
      </span>
      {children}
    </>
  );
}
