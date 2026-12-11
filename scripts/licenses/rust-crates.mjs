// Rust crates of the desktop shell, as reported by `cargo metadata`.
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";

/** Every crate in the desktop shell's lock file except the shell itself. */
export function listRustCrates(manifestDir) {
  const json = execFileSync("cargo", ["metadata", "--format-version", "1", "--locked"], {
    cwd: manifestDir,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  const metadata = JSON.parse(json);
  const own = new Set(metadata.workspace_members);
  return metadata.packages.filter((crate) => !own.has(crate.id)).map(toPackage);
}

function toPackage(crate) {
  return {
    source: "crate",
    name: crate.name,
    version: crate.version,
    license: crate.license,
    homepage: crate.repository ?? crate.homepage ?? null,
    dir: dirname(crate.manifest_path),
  };
}
