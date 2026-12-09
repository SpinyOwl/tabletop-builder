import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { buildResourceTree, type Project, type ResourceRef, type TreeNode } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Tree } from "../ui/Tree";
import { useStoredSet } from "./useStoredSet";

const OPEN_BY_DEFAULT = ["category:decks", "category:components"];

/** Work-area path that edits a resource, for the kinds that have an editor. */
function pathOf(projectId: string, ref: ResourceRef): string | undefined {
  const base = `/p/${projectId}`;
  if (ref.kind === "component") return `${base}/c/${ref.id}`;
  if (ref.kind === "variable" || ref.kind === "icon" || ref.kind === "keyword") {
    return `${base}/resources`;
  }
  return undefined;
}

/** Tree key of the component open in the work area, if any. */
function activeKeyOf(pathname: string): string | undefined {
  const id = /\/c\/([^/]+)/.exec(pathname)?.[1];
  return id ? `component:${id}` : undefined;
}

/** The project's resources by category; a click opens the resource's editor. */
export function ResourceTree({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const [expanded, setExpanded] = useStoredSet(`tree.${project.id}`, OPEN_BY_DEFAULT);

  const open = (node: TreeNode) => {
    const path = node.ref && pathOf(project.id, node.ref);
    if (path) void navigate(path);
    else if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
  };

  return (
    <Tree
      label={t("workbench.explorer")}
      nodes={nodes}
      expanded={expanded}
      onToggle={setExpanded}
      activeKey={activeKeyOf(pathname)}
      onOpen={open}
      renderRow={(node) => <ResourceRow node={node} />}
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
