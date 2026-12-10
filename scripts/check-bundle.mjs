// Fails the build when the web bundle grows past its budget (gzip bytes).
// JavaScript counts twice: what the first page load fetches (the entry
// scripts and their preloads in index.html) and chunks loaded on demand,
// such as the PDF writer and font parser that load only for an export.
// The code editor (Monaco chunks, their CSS and language workers) loads only
// in a markup or stylesheet tab and has a budget of its own.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET = { js: 400 * 1024, lazyJs: 800 * 1024, css: 40 * 1024, codeEditor: 1800 * 1024 };
const CODE_EDITOR = /(^|\/)(monaco-[^/]*\.(js|css)|[^/]*\.worker-[^/]*\.js)$/;
const dir = process.argv[2] ?? "apps/web/dist";

function walk(d) {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Paths (relative to `dir`) of the scripts index.html loads up front. */
function initialScripts() {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const refs = html.matchAll(
    /<(?:script[^>]*\ssrc|link[^>]*rel="modulepreload"[^>]*\shref)="\/?([^"]+\.js)"/g,
  );
  return new Set([...refs].map((m) => m[1]));
}

const initial = initialScripts();
const totals = { js: 0, lazyJs: 0, css: 0, codeEditor: 0 };
for (const file of walk(dir)) {
  const rel = relative(dir, file).split("\\").join("/");
  const kind = CODE_EDITOR.test(rel)
    ? "codeEditor"
    : file.endsWith(".css")
      ? "css"
      : !file.endsWith(".js")
        ? null
        : initial.has(rel)
          ? "js"
          : "lazyJs";
  if (kind) totals[kind] += gzipSync(readFileSync(file)).length;
}
if (totals.js === 0) {
  console.error(`No entry JavaScript found in ${dir}: was the app built?`);
  process.exit(1);
}
let failed = false;
for (const [k, size] of Object.entries(totals)) {
  const ok = size <= BUDGET[k];
  failed ||= !ok;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${k}: ${(size / 1024).toFixed(1)} KB gzip (budget ${BUDGET[k] / 1024} KB)`,
  );
}
process.exit(failed ? 1 : 0);
