// PR size rule: at most 8 large or 16 small implementation files per pull
// request. A large file counts as two small ones, so mixes are allowed too
// (e.g. 5 large + 6 small). Only source files count; tests, docs, configs,
// lockfiles and images do not.

export const SMALL_FILE_MAX_LINES = 100;
export const BUDGET = 16;
export const LARGE_FILE_COST = 2;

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
 */
export function measure(files) {
  const counted = files.filter((f) => isImplementation(f.path));
  const large = counted.filter((f) => f.lines > SMALL_FILE_MAX_LINES);
  const small = counted.length - large.length;
  const cost = small + large.length * LARGE_FILE_COST;
  return { counted, large: large.length, small, cost, ok: cost <= BUDGET };
}
