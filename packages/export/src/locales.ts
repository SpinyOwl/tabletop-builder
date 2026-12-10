import type { PrintProfile, Project } from "@ttb/core";

/**
 * Languages to export, in project order: the default one, all of them, or
 * the profile's list (languages the project lacks are skipped; none left
 * means the default).
 */
export function exportLocales(project: Project, profile: Pick<PrintProfile, "locales">): string[] {
  const { locales } = profile;
  if (locales === "all") return [...project.locales];
  if (locales === "default") return [project.defaultLocale];
  const known = project.locales.filter((l) => locales.includes(l));
  return known.length > 0 ? known : [project.defaultLocale];
}
