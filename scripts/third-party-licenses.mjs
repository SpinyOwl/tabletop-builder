// Writes third-party-licenses.json and THIRD-PARTY-NOTICES.txt into the web
// build, plus the app's own LICENSE.txt. Fails when a dependency's license is
// outside the allowlist in scripts/licenses/policy.mjs.
// Usage: node scripts/third-party-licenses.mjs [--crates]
//   --crates  also list the desktop shell's Rust crates (needs cargo)
import { copyFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readLicenseText } from "./licenses/license-text.mjs";
import { buildNotices, findDisallowed, formatNoticesText } from "./licenses/notices.mjs";
import { listNpmPackages } from "./licenses/npm-packages.mjs";
import { listRustCrates } from "./licenses/rust-crates.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "apps/web/dist");
const withCrates = process.argv.includes("--crates");

const packages = [
  ...listNpmPackages(root),
  ...(withCrates ? listRustCrates(join(root, "apps/desktop/src-tauri")) : []),
];

const disallowed = findDisallowed(packages);
if (disallowed.length > 0) {
  for (const pkg of disallowed)
    console.error(`${pkg.source} ${pkg.name} ${pkg.version}: ${pkg.license ?? "no license"}`);
  console.error("\nThese licenses are not in the allowlist (scripts/licenses/policy.mjs).");
  process.exit(1);
}

const notices = buildNotices(packages, readLicenseText);
writeFileSync(join(dist, "third-party-licenses.json"), JSON.stringify(notices));
writeFileSync(join(dist, "THIRD-PARTY-NOTICES.txt"), formatNoticesText(notices));
copyFileSync(join(root, "LICENSE"), join(dist, "LICENSE.txt"));
console.log(
  `Third-party notices: ${notices.packages.length} packages, ${notices.texts.length} license texts.`,
);
