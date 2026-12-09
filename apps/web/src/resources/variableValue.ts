import type { Localized, Project, Scalar, Variable } from "@ttb/core";

export const VARIABLE_TYPES = ["text", "number", "color"] as const;
type VariableType = Variable["type"];

/** Letters, digits and _; no leading digit or $ (reserved for system variables). */
const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function isNewVariableName(project: Project, name: string): boolean {
  return VARIABLE_NAME.test(name) && !(name in project.variables);
}

/** Languages that get their own input: text varies per language, other types don't. */
export function inputLocales(variable: Variable, project: Project): string[] {
  return variable.type === "text" && project.locales.length > 1
    ? project.locales
    : [project.defaultLocale];
}

/** Text of a value in one language's input; a plain value shows in every language. */
export function variableInput(value: Localized, locale: string): string {
  const v = value !== null && typeof value === "object" ? value[locale] : value;
  return v === null || v === undefined ? "" : String(v);
}

/** Numbers stay numbers when the input reads as one. */
function parseInput(type: VariableType, raw: string): Scalar {
  const numeric = raw.trim() !== "" && Number.isFinite(Number(raw));
  return type === "number" && numeric ? Number(raw) : raw;
}

/** A localized value with one language set; stays plain while the project has one language. */
export function withLocaleValue(
  current: Localized | undefined,
  value: Scalar,
  locale: string,
  project: Project,
): Localized {
  if (project.locales.length < 2) return value;
  const perLocale =
    current !== null && typeof current === "object"
      ? current
      : current === undefined
        ? {}
        : { [project.defaultLocale]: current };
  return { ...perLocale, [locale]: value };
}

/** The variable with one language's input applied. */
export function withInput(
  variable: Variable,
  raw: string,
  locale: string,
  project: Project,
): Variable {
  const value = parseInput(variable.type, raw);
  if (inputLocales(variable, project).length < 2) return { ...variable, value };
  return { ...variable, value: withLocaleValue(variable.value, value, locale, project) };
}

/** The variable as another type, keeping its default-language value. */
export function withType(variable: Variable, type: VariableType, project: Project): Variable {
  const raw = variableInput(variable.value, project.defaultLocale);
  return { type, value: parseInput(type, raw) };
}
