/** Characters no common file system accepts in a name, plus control characters. */
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\\/:*?"<>|\u0000-\u001f]+/g;

/** File-system-safe form of a resource name; `fallback` when nothing is left. */
export function safeFileName(name: string, fallback: string): string {
  const cleaned = name
    .replace(UNSAFE, "_")
    .trim()
    // Windows drops trailing dots and spaces silently.
    .replace(/[. ]+$/, "");
  return cleaned || fallback;
}

/**
 * Hands out unique file names within one folder. A clash, ignoring case as
 * Windows and macOS do, gets " (2)", " (3)"… before the extension.
 */
export function createNamer() {
  const taken = new Set<string>();
  return (base: string, extension = ""): string => {
    let name = base + extension;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} (${n})${extension}`;
    taken.add(name.toLowerCase());
    return name;
  };
}

/** Splits "art.final.png" into ["art.final", ".png"]. */
export function splitExtension(fileName: string): [string, string] {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? [fileName.slice(0, dot), fileName.slice(dot)] : [fileName, ""];
}
