import { zipSync, type Zippable } from "fflate";

export interface WrittenFile {
  path: string;
  bytes: Uint8Array;
}

export interface Download {
  name: string;
  bytes: Uint8Array;
  mime: string;
}

const MIME: Record<string, string> = {
  png: "image/png",
  pdf: "application/pdf",
  json: "application/json",
  svg: "image/svg+xml",
  dxf: "image/vnd.dxf",
};

const mimeOf = (path: string) => MIME[path.split(".").at(-1) ?? ""] ?? "application/octet-stream";

/** One file downloads as itself; several go into `<zipStem>.zip`, folders kept. */
export function bundleFiles(files: readonly WrittenFile[], zipStem: string): Download | undefined {
  const [only] = files;
  if (!only) return undefined;
  if (files.length === 1) {
    return { name: only.path.split("/").at(-1)!, bytes: only.bytes, mime: mimeOf(only.path) };
  }
  const entries: Zippable = {};
  for (const file of files) entries[file.path] = [file.bytes, { level: 0 }];
  return { name: `${zipStem}.zip`, bytes: zipSync(entries), mime: "application/zip" };
}
