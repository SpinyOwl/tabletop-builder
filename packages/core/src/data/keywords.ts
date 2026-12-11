import type { Keyword } from "../model/data";
import type { Project } from "../model/project";

/** Every name a keyword goes by: its own and those in other languages. */
export function keywordNames(keyword: Keyword): string[] {
  const others = Object.values(keyword.names).filter((n) => n && n !== keyword.name);
  return [keyword.name, ...new Set(others)];
}

/** The keyword's name in a language, falling back to its own name. */
export function keywordLabel(keyword: Keyword, locale: string | undefined): string {
  return (locale && keyword.names[locale]) || keyword.name;
}

/** The keyword {{keyword:X}} means: X is its name in any language. */
export function findKeyword(project: Pick<Project, "keywords">, name: string): Keyword | undefined {
  return (
    project.keywords.find((k) => k.name === name) ??
    project.keywords.find((k) => keywordNames(k).includes(name))
  );
}
