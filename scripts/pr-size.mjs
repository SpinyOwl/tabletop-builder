// PR size rule: at most 8 large or 15 small implementation files per pull
// request. Mixes are allowed in proportion: a small file uses 1/15 of the
// budget and a large one 1/8 (e.g. 4 large + 7 small fits). Only source files
// count; tests, docs, configs, lockfiles and images do not.

export const SMALL_FILE_MAX_LINES = 100;
export const MAX_SMALL_FILES = 15;
export const MAX_LARGE_FILES = 8;

// Integer cost units: a full budget equals MAX_SMALL_FILES * MAX_LARGE_FILES.
const SMALL_FILE_COST = MAX_LARGE_FILES;
const LARGE_FILE_COST = MAX_SMALL_FILES;
const BUDGET = MAX_SMALL_FILES * MAX_LARGE_FILES;

const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|css|rs|html)$/;

const NOT_IMPLEMENTATION = [
  /(^|\/)(e2e|test|tests|__tests__)\//,
  /\.(test|spec)\.[cm]?[jt]sx?$/,
  /(^|\/)[^/]*\.config\.[cm]?[jt]s$/,
  /(^|\/)build\.rs$/,
];

/** True for source files the rule counts. */
export function isImplementation(path) {
  return SOURCE.test(path) && !NOT_IMPLEMENTATION.some((re) => re.test(path));
}

/**
 * @param files {{ path: string, lines: number }[]} changed files with their
 *   line count after the change (0 for deleted files)
 * @returns counted files, large/small counts, `used` = share of the budget
 *   in percent, and `ok` when the budget is not exceeded
 */
export function measure(files) {
  const counted = files.filter((f) => isImplementation(f.path));
  const large = counted.filter((f) => f.lines > SMALL_FILE_MAX_LINES).length;
  const small = counted.length - large;
  const cost = small * SMALL_FILE_COST + large * LARGE_FILE_COST;
  const used = Math.round((cost / BUDGET) * 100);
  return { counted, large, small, used, ok: cost <= BUDGET };
}
