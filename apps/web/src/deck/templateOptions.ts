import { findComponent, type Component, type Project } from "@ttb/core";

/** Any template can make a deck; ones the size of the current template come first. */
export function templateOptions(project: Project, current: string) {
  const now = findComponent(project, current);
  const sameSize = (c: Component) =>
    now !== undefined && c.width === now.width && c.height === now.height;
  const sorted = [
    ...project.components.filter(sameSize),
    ...project.components.filter((c) => !sameSize(c)),
  ];
  return sorted.map((c) => ({ value: c.id, label: c.name }));
}
