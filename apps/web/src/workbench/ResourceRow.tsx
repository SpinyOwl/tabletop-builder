import type { ResourceRef, TemplateTraits, TreeNode } from "@ttb/core";
import { formatSizeMm } from "../editor/units";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import {
  CATEGORY_ICONS,
  FEATURE_ICONS,
  FOLDER_ICON,
  RESOURCE_ICONS,
  SHAPE_ICONS,
} from "./treeIcons";

/** A template as its row shows it: outline, features and size. */
export interface TemplateLook {
  traits: TemplateTraits;
  width: number;
  height: number;
}

/** What rows need from the project beyond their node to pick icons and notes. */
export interface RowLook {
  templates: ReadonlyMap<string, TemplateLook>;
  /** Each deck's template id. */
  deckTemplates: ReadonlyMap<string, string>;
}

/** Resources under a row: contents of folders, variants, not deck links. */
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

const templateOf = (ref: ResourceRef, look: RowLook) =>
  ref.kind === "component" ? look.templates.get(ref.id) : undefined;

/**
 * A template shows its outline; a deck of round, hex or shaped pieces
 * (tokens) shows that outline too, other decks the deck icon.
 */
function refIcon(ref: ResourceRef, look: RowLook) {
  const template = templateOf(ref, look);
  if (template) return SHAPE_ICONS[template.traits.shape];
  const deckTemplate = ref.kind === "deck" && look.deckTemplates.get(ref.id);
  const shape = deckTemplate && look.templates.get(deckTemplate)?.traits.shape;
  return shape && shape !== "portrait" && shape !== "landscape"
    ? SHAPE_ICONS[shape]
    : RESOURCE_ICONS[ref.kind];
}

export function ResourceRow({ node, look }: { node: TreeNode; look: RowLook }) {
  const { t } = useI18n();
  if (node.folder) return <RowLabel icon={FOLDER_ICON} label={node.label} />;
  if (node.ref) return <RefRow node={node} resource={node.ref} look={look} />;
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
 * A resource row. A template shows badges for its features and, where the
 * tree is wide enough, its size; a deck link names its role instead.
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
  const template = role ? undefined : templateOf(resource, look);
  const size = template && formatSizeMm(template.width, template.height, t);
  const features = template?.traits.features ?? [];
  const hint = size && [size, ...features.map((f) => t(`trait.${f}`))].join(" · ");
  return (
    <RowLabel icon={refIcon(resource, look)} label={node.label} hint={hint}>
      {role && <span className="tree-role">{t(`tree.role.${role}`)}</span>}
      {features.length > 0 && (
        <span className="tree-badges" aria-hidden="true">
          {features.map((f) => (
            <span key={f} className="tree-badge" data-feature={f}>
              <Icon of={FEATURE_ICONS[f]} size={11} />
            </span>
          ))}
        </span>
      )}
      {template && (
        <span className="tree-size" aria-hidden="true">
          {`${template.width}×${template.height}`}
        </span>
      )}
    </RowLabel>
  );
}

interface RowLabelProps {
  icon: Parameters<typeof Icon>[0]["of"];
  label: string;
  /** What the resource is beyond its name, shown on hover over the icon and the name. */
  hint?: string | undefined;
  empty?: boolean;
  children?: React.ReactNode;
}

/** Icon, name and optional trailing notes (count, role, badges, size). */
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
