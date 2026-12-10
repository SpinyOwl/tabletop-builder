import { newId } from "../model/factory";
import type { Table } from "../model/data";

const LINK = /^https:\/\/docs\.google\.com(\/[^?#]*)(\?[^#]*)?(#.*)?$/;
const PUBLISHED = /^\/spreadsheets\/d\/e\/([\w-]+)\/pub(html)?$/;
const SHARED = /^\/spreadsheets\/d\/([\w-]+)(\/.*)?$/;
const GID = /[?&#]gid=(\d+)/;

/**
 * The CSV address of a Google Sheet link: a "Publish to web" link (pubhtml or
 * pub) or a shared edit link of a public sheet. Undefined for other links.
 */
export function sheetCsvUrl(link: string): string | undefined {
  const parts = LINK.exec(link.trim());
  if (!parts) return undefined;
  const [, path = "", query = "", hash = ""] = parts;
  const gid = GID.exec(query)?.[1] ?? GID.exec(hash)?.[1];
  const sheet = gid ? `&gid=${gid}` : "";
  const published = PUBLISHED.exec(path);
  if (published)
    return `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub?output=csv${sheet}`;
  const shared = SHARED.exec(path);
  if (shared)
    return `https://docs.google.com/spreadsheets/d/${shared[1]}/export?format=csv${sheet}`;
  return undefined;
}

/**
 * Ids for rows of a sheet without an `#id` column: the table's existing ids
 * by position, so per-card edits stay on the same row across refreshes.
 */
export function idsByPosition(table: Table): () => string {
  let next = 0;
  return () => table.rows[next++]?.id ?? newId("r");
}
