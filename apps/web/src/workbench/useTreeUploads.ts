import type { ResourceCategory, TreeNode } from "@ttb/core";
import { useUploads } from "../resources/useUploads";
import type { MenuCommands } from "./TreeMenu";

/** Rows opened to show files uploaded from the tree header: the Data section and its assets. */
const ASSETS_PATH = ["section:data", "category:assets"];

/**
 * Upload commands of the tree: the context menu of «Images and fonts» and its
 * folders uploads there, the header "+" into the category; both then open
 * the rows that show the new files.
 */
export function useTreeUploads(
  categories: ReadonlyMap<string, ResourceCategory>,
  expand: (key: string) => void,
) {
  const { uploadImages, uploadFonts } = useUploads();
  /** Opens the rows down to «Images and fonts» once something was added there. */
  const revealAssets = (added: readonly unknown[]) =>
    added.length > 0 && ASSETS_PATH.forEach(expand);
  const commandsFor = (node: TreeNode): MenuCommands => {
    if (categories.get(node.key) !== "assets") return {};
    const reveal = (added: readonly unknown[]) => added.length > 0 && expand(node.key);
    return {
      uploadImages: () => void uploadImages(node.folder).then(reveal),
      uploadFonts: () => void uploadFonts(node.folder).then(reveal),
    };
  };
  return { revealAssets, commandsFor };
}
