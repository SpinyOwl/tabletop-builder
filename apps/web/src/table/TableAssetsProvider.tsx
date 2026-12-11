import { useMemo, type ReactNode } from "react";
import type { Project } from "@ttb/core";
import { useAssetHrefs } from "../editor/useAssetHrefs";
import { TableAssetsContext } from "./tableAssets";

/** Gives the table's cells the project's pictures and their loaded URLs. */
export function TableAssetsProvider(props: { project: Project; children: ReactNode }) {
  const { project, children } = props;
  const href = useAssetHrefs(project);
  const value = useMemo(() => {
    const images = project.assets.filter((a) => a.kind === "image");
    const find = (ref: string) => images.find((a) => a.id === ref || a.name === ref);
    return { images, find, href };
  }, [project.assets, href]);
  return <TableAssetsContext.Provider value={value}>{children}</TableAssetsContext.Provider>;
}
