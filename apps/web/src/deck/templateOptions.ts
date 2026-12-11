import { findTemplate, type Template, type Project } from "@ttb/core";

/** Any template can make a deck; ones the size of the current template come first. */
export function templateOptions(project: Project, current: string) {
  const now = findTemplate(project, current);
  const sameSize = (c: Template) =>
    now !== undefined && c.width === now.width && c.height === now.height;
  const sorted = [
    ...project.templates.filter(sameSize),
    ...project.templates.filter((c) => !sameSize(c)),
  ];
  return sorted.map((c) => ({ value: c.id, label: c.name }));
}
