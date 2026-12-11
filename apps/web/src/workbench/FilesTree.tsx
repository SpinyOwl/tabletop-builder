import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { projectFileIndex, type Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS } from "../resources/resourceTabs";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/Icon";
import { Tree } from "../ui/Tree";
import { fileIcon, fileNodes, type FileNode } from "./fileNodes";
import { activePath, editorPath } from "./tabs";
import { useTabs } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";
import { FOLDER_ICON } from "./treeIcons";

/** Work-area path a file opens: its resource's editor, its category's tab or the overview. */
function pathOf(node: FileNode): string | undefined {
  const entry = node.entry;
  if (!entry) return undefined;
  if (entry.ref) return editorPath(entry.ref);
  const tab = RESOURCE_TABS.find((name) => name === entry.category);
  if (tab) return `resources/${tab}`;
  return entry.path === "project.json" ? "" : undefined;
}

function findKey(nodes: readonly FileNode[], path: string): string | undefined {
  for (const node of nodes) {
    if (node.entry && pathOf(node) === path && path !== "") return node.key;
    const inner = findKey(node.children, path);
    if (inner) return inner;
  }
  return undefined;
}

/** The project as the folder it is saved to: the same files and names as on disk. */
export function FilesTree({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const nodes = useMemo(() => fileNodes(projectFileIndex(project)), [project]);
  const [expanded, setExpanded] = useStoredSet(`files.${project.id}`, []);

  const open = (node: FileNode, pin = false) => {
    const path = pathOf(node);
    if (path === undefined) {
      if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
      return;
    }
    if (path) useTabs.getState().open(path, pin);
    void navigate(`/p/${project.id}/${path}`);
  };

  return (
    <>
      <div className="wb-section-head">
        <h2 className="label tree-title">{t("files.title")}</h2>
      </div>
      <Hint className="files-hint" text={t("files.hint")} />
      <Tree
        label={t("files.title")}
        nodes={nodes}
        expanded={expanded}
        onToggle={setExpanded}
        activeKey={findKey(nodes, activePath(pathname, project.id))}
        onOpen={(node) => open(node)}
        onPin={(node) => open(node, true)}
        renderRow={(node) => (
          <>
            <span className="tree-icon">
              <Icon of={node.entry ? fileIcon(node.label) : FOLDER_ICON} size={14} />
            </span>
            <span className="tree-label" title={node.entry?.path}>
              {node.label}
            </span>
          </>
        )}
      />
    </>
  );
}
