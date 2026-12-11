import { useMemo, type ReactNode } from "react";
import { suggestedValues, type Project, type Table } from "@ttb/core";
import { useAssetHrefs } from "../editor/useAssetHrefs";
import { TableAssetsContext } from "./tableAssets";

/** Gives the table's cells the project's pictures, their loaded URLs and suggested names. */
export function TableAssetsProvider(props: {
  project: Project;
  table: Table;
  children: ReactNode;
}) {
  const { project, table, children } = props;
  const href = useAssetHrefs(project);
  const value = useMemo(() => {
    const images = project.assets.filter((a) => a.kind === "image");
    const find = (ref: string) => images.find((a) => a.id === ref || a.name === ref);
    const suggestions = (columnId: string) => suggestedValues(project, table, columnId);
    return { images, find, href, suggestions };
  }, [project, table, href]);
  return <TableAssetsContext.Provider value={value}>{children}</TableAssetsContext.Provider>;
}
