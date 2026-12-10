// Usage: node scripts/set-desktop-version.mjs <version>
// Writes the version into the desktop app's tauri.conf.json, which names the
// installers and is the version the updater compares, and into the web app's
// package.json, which the app shows (About, library footer). The release
// workflow calls it with the tag's version, so nothing is bumped by hand.
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`Not a semantic version: "${version}"`);
  process.exit(1);
}
for (const file of ["apps/desktop/src-tauri/tauri.conf.json", "apps/web/package.json"]) {
  const path = new URL(`../${file}`, import.meta.url);
  const json = JSON.parse(readFileSync(path, "utf8"));
  json.version = version;
  writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
}
console.log(`Desktop version ${version}`);
