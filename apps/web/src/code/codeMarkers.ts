import type { FieldEntry } from "@ttb/core";
import type { HtmlBlockIssue } from "@ttb/render-html";

/** A stretch of the source (offsets) to underline. */
export interface SourceRange {
  start: number;
  end: number;
}

/** A problem shown in the code editor: underlined, its message on hover. */
export interface CodeMarker extends SourceRange {
  message: string;
}

const PLACEHOLDER = /\{\{([^{}]+)\}\}/g;
const ROW = "row.";
const PROJECT = "project.";
const KEYWORD = "keyword:";
const TRANSLATION = "t:";
/** {{$i}} counts the copies of data-repeat. */
const REPEAT_INDEX = "$i";

/** The tag that starts at `start`, as far as its closing ">". */
export function openingTag(html: string, start: number): SourceRange {
  const close = html.indexOf(">", start);
  return { start, end: close < 0 ? start : close + 1 };
}

/**
 * Where an issue is in the markup source: the opening tag it was found at,
 * narrowed to the attribute a removed attribute names. Undefined for issues
 * of the whole block (e.g. a missing markup).
 */
export function issueRange(html: string, issue: HtmlBlockIssue["issue"]): SourceRange | undefined {
  if (issue.at === undefined) return undefined;
  const tag = openingTag(html, issue.at);
  if (issue.kind !== "droppedAttribute") return tag;
  const name = issue.detail.split(" ").at(-1)!;
  const found = html.slice(tag.start, tag.end).toLowerCase().indexOf(` ${name}`);
  if (found < 0) return tag;
  const start = tag.start + found + 1;
  return { start, end: start + name.length };
}

/** Whether a {{name}} names something the project has. */
function isKnown(name: string, catalog: readonly FieldEntry[]): boolean {
  const has = (kinds: readonly FieldEntry["kind"][], n: string) =>
    catalog.some((e) => kinds.includes(e.kind) && e.name === n);
  if (name.startsWith(TRANSLATION) || name === REPEAT_INDEX) return true;
  if (name.startsWith(KEYWORD)) return has(["keyword"], name.slice(KEYWORD.length).trim());
  if (name.startsWith(ROW)) return has(["column"], name.slice(ROW.length));
  if (name.startsWith(PROJECT)) return has(["variable"], name.slice(PROJECT.length));
  return has(["column", "variable", "system"], name);
}

/** Every {{…}} in the source that names no column, variable, system field or keyword. */
export function unknownFields(
  html: string,
  catalog: readonly FieldEntry[],
): (SourceRange & { name: string })[] {
  return [...html.matchAll(PLACEHOLDER)].flatMap((match) => {
    const name = match[1]!.trim();
    if (isKnown(name, catalog)) return [];
    return [{ start: match.index, end: match.index + match[0].length, name }];
  });
}
