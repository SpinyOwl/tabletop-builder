// PR size rule: at most 5 large or 10 small implementation files per pull
// request. A large file counts as two small ones, so mixes are allowed too
// (e.g. 3 large + 4 small). Tests, docs and generated files are not counted.

export const SMALL_FILE_MAX_LINES = 100;
export const BUDGET = 10;
export const LARGE_FILE_COST = 2;

const NOT_IMPLEMENTATION = [
  /(^|\/)(e2e|test|tests|__tests__)\//,
  /\.(test|spec)\.[cm]?[jt]sx?$/,
  /\.md$/,
  /^docs\//,
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)Cargo\.lock$/,
  /\.(png|jpe?g|gif|ico|icns|svg|webp|woff2?|ttf)$/,
];

/** True for files the rule counts: source, styles, configs, workflows. */
export function isImplementation(path) {
  return !NOT_IMPLEMENTATION.some((re) => re.test(path));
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
