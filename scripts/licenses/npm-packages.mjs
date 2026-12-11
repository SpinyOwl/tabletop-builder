// Production npm packages of the web app, as reported by `pnpm licenses`.
import { execFileSync } from "node:child_process";

/** Every production dependency of @ttb/web and the workspace packages it uses. */
export function listNpmPackages(root) {
  const json = execFileSync(
    "pnpm",
    ["--filter", "@ttb/web...", "licenses", "list", "--prod", "--json"],
    {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return Object.values(JSON.parse(json)).flatMap((entries) => entries.flatMap(toPackages));
}

function toPackages(entry) {
  return entry.versions.map((version, index) => ({
    source: "npm",
    name: entry.name,
    version,
    license: entry.license,
    homepage: entry.homepage ?? null,
    dir: entry.paths[index] ?? entry.paths[0],
  }));
}
