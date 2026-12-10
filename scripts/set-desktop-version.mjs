// Usage: node scripts/set-desktop-version.mjs <version>
// Writes the version into the desktop app's tauri.conf.json, which names the
// installers and is the version the updater compares. The release workflow
// calls it with the tag's version, so nothing has to be bumped by hand.
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`Not a semantic version: "${version}"`);
  process.exit(1);
}
const path = new URL("../apps/desktop/src-tauri/tauri.conf.json", import.meta.url);
const config = JSON.parse(readFileSync(path, "utf8"));
config.version = version;
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);
console.log(`Desktop version ${version}`);
