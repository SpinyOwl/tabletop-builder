// Reads the license and notice files a package ships next to its manifest.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const LICENSE_FILE = /^(licen[cs]e|copying|notice|unlicense|ofl)([-._].*)?$/i;

/** The package's license files joined into one text, or null when it ships none. */
export function readLicenseText(dir) {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir)
    .filter((name) => LICENSE_FILE.test(name) && statSync(join(dir, name)).isFile())
    .sort();
  if (files.length === 0) return null;
  return files.map((name) => readFileSync(join(dir, name), "utf8").trim()).join("\n\n");
}
