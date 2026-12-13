import { PlyMaterialSchema, type PlyMaterial, type Project } from "@ttb/core";

/** Materials the project's layered templates are cut from, in the usual order. */
export function projectMaterials(project: Project): PlyMaterial[] {
  const used = new Set(project.templates.flatMap((c) => c.plies.map((p) => p.material)));
  return PlyMaterialSchema.options.filter((m) => used.has(m));
}
