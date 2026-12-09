// Fails the build when the web bundle grows past its budget (gzip bytes).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET = { js: 400 * 1024, css: 40 * 1024 };
const dir = process.argv[2] ?? "apps/web/dist";

function walk(d) {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const totals = { js: 0, css: 0 };
for (const file of walk(dir)) {
  const ext = file.endsWith(".js") ? "js" : file.endsWith(".css") ? "css" : null;
  if (ext) totals[ext] += gzipSync(readFileSync(file)).length;
}
if (totals.js === 0) {
  console.error(`No JavaScript found in ${dir}: was the app built?`);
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
