import type { Project } from "../model/project";
import { resolveLocalized, type LocaleRequest, type Resolved } from "./localize";

const PROJECT_PREFIX = "project.";

/**
 * A project variable by name, written as {{name}} or {{project.name}},
 * in the requested language. Undefined when the project has no such variable.
 */
export function projectVariable(
  project: Project,
  name: string,
  req: LocaleRequest,
): Resolved | undefined {
  const key = name.startsWith(PROJECT_PREFIX) ? name.slice(PROJECT_PREFIX.length) : name;
  const variable = project.variables[key];
  return variable && resolveLocalized(variable.value, req);
}
