import type { FontFaceInfo } from "../file/fontFace";
import type { Asset, Project } from "./project";

/** Adds a stored file to the project's assets unless it is there already. Mutates the project. */
export function addAsset(project: Project, asset: Asset): void {
  if (!project.assets.some((a) => a.id === asset.id)) project.assets.push(asset);
}

/**
 * Adds an uploaded font file and lists its face for text, replacing the file
 * of a face already listed. Mutates the project.
 */
export function addUploadedFont(project: Project, asset: Asset, face: FontFaceInfo): void {
  addAsset(project, asset);
  const same = project.fonts.find(
    (f) => f.family === face.family && f.weight === face.weight && f.style === face.style,
  );
  if (same) Object.assign(same, { asset: asset.id, source: "upload" as const });
  else project.fonts.push({ ...face, asset: asset.id, source: "upload" });
}
