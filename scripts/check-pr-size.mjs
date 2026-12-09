// Fails CI when a pull request changes too many implementation files.
// Usage: node scripts/check-pr-size.mjs <base-ref>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { BUDGET, LARGE_FILE_COST, SMALL_FILE_MAX_LINES, measure } from "./pr-size.mjs";

const base = process.argv[2] ?? "origin/main";
const changed = execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

const lineCount = (path) => (existsSync(path) ? readFileSync(path, "utf8").split("\n").length : 0);

const result = measure(changed.map((path) => ({ path, lines: lineCount(path) })));
for (const f of result.counted) {
  console.log(`${f.lines > SMALL_FILE_MAX_LINES ? "large" : "small"}  ${f.lines}\t${f.path}`);
}
console.log(
  `\n${result.large} large (>${SMALL_FILE_MAX_LINES} lines, cost ${LARGE_FILE_COST}) + ` +
    `${result.small} small = ${result.cost} of ${BUDGET}`,
);
if (!result.ok) {
  console.error("PR too large: split it (max 5 large or 10 small implementation files).");
  process.exit(1);
}
