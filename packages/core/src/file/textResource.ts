/**
 * Markups and stylesheets are stored as plain .html/.css files so they open in
 * any editor. The resource fields other than the name and text (id, folder)
 * ride in a comment on the first line; the name is the file name.
 */
export type TextFileKind = "html" | "css";

export interface TextResourceMeta {
  id: string;
  folder?: string | undefined;
}

const COMMENT = {
  html: { open: "<!-- ttb ", close: " -->" },
  css: { open: "/* ttb ", close: " */" },
} as const;

export function encodeTextResource(kind: TextFileKind, meta: TextResourceMeta, text: string) {
  const { open, close } = COMMENT[kind];
  const head = JSON.stringify(meta.folder ? { id: meta.id, folder: meta.folder } : { id: meta.id });
  return `${open}${head}${close}\n${text}`;
}

/** Splits a file into its header and text; a file without a header gets `meta` undefined. */
export function decodeTextResource(
  kind: TextFileKind,
  content: string,
): { meta?: TextResourceMeta; text: string } {
  const { open, close } = COMMENT[kind];
  const newline = content.indexOf("\n");
  const first = newline < 0 ? content : content.slice(0, newline);
  if (!first.startsWith(open) || !first.trimEnd().endsWith(close)) return { text: content };
  try {
    const json = first.trimEnd().slice(open.length, -close.length);
    const meta = JSON.parse(json) as TextResourceMeta;
    if (typeof meta.id !== "string") return { text: content };
    return { meta, text: newline < 0 ? "" : content.slice(newline + 1) };
  } catch {
    return { text: content };
  }
}
