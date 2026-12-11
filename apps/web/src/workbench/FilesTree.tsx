import { useLocation } from "react-router";
import { useMemo, useState } from "react";
import type { Project, ProjectFileEntry } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Hint } from "../ui/Hint";
import { Icon } from "../ui/Icon";
import { Tree } from "../ui/Tree";
import { fileIcon, fileNodes, type FileNode } from "./fileNodes";
import { editorPathOfFile, savedFolder, sourcePathOf } from "./sourceFiles";
import { activePath } from "./tabs";
import { TreeMenu } from "./TreeMenu";
import { useOpenTab } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";
import { FOLDER_ICON } from "./treeIcons";

/** Work-area path a click opens: the file's editor, else the file as text. */
function pathOf(node: FileNode): string | undefined {
  const entry = node.entry;
  return entry && (editorPathOfFile(entry) ?? sourcePathOf(entry));
}

const isShownAt = (entry: ProjectFileEntry, path: string) =>
  (path !== "" && editorPathOfFile(entry) === path) || sourcePathOf(entry) === path;

function findKey(nodes: readonly FileNode[], path: string): string | undefined {
  for (const node of nodes) {
    if (node.entry && isShownAt(node.entry, path)) return node.key;
    const inner = findKey(node.children, path);
    if (inner) return inner;
  }
  return undefined;
}

/** The project as the folder it is saved to: the same files and names as on disk. */
export function FilesTree({ project }: { project: Project }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const nodes = useMemo(() => fileNodes(savedFolder(project).index), [project]);
  const [expanded, setExpanded] = useStoredSet(`files.${project.id}`, []);
  const [menu, setMenu] = useState<{ entry: ProjectFileEntry; at: { x: number; y: number } }>();
  const showPath = useOpenTab(project.id);

  const open = (node: FileNode, pin = false) => {
    const path = pathOf(node);
    if (path === undefined) {
      if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
      return;
    }
    showPath(path, pin);
  };

  const commandsFor = (entry: ProjectFileEntry) => {
    const editor = editorPathOfFile(entry);
    const source = sourcePathOf(entry);
    return {
      open: editor === undefined ? undefined : () => showPath(editor),
      source: source === undefined ? undefined : () => showPath(source),
    };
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
        onMenu={(node, at) => {
          // Assets open nowhere: no menu rather than an empty one.
          if (node.entry && pathOf(node) !== undefined) setMenu({ entry: node.entry, at });
        }}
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
      {menu && (
        <TreeMenu
          node={{ label: menu.entry.path }}
          at={menu.at}
          commands={commandsFor(menu.entry)}
          onClose={() => setMenu(undefined)}
        />
      )}
    </>
  );
}
