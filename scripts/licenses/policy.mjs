// Which dependency licenses Tabletop Builder may ship. All are permissive or
// file-level copyleft (MPL-2.0) and compatible with FCL-1.0-MIT.
export const ALLOWED_LICENSES = new Set([
  "0BSD",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BSL-1.0",
  "CC0-1.0",
  "ISC",
  "MIT",
  "MIT-0",
  "MPL-2.0",
  "OFL-1.1",
  "Unicode-3.0",
  "Unicode-DFS-2016",
  "Unlicense",
  "Zlib",
]);

/**
 * Splits an SPDX-like expression into AND-terms, each a list of OR-options.
 * Accepts the legacy "MIT/Apache-2.0" form and drops "WITH <exception>".
 */
export function parseLicenseExpression(expression) {
  const flat = expression
    .replace(/[()]/g, " ")
    .replace(/\//g, " OR ")
    .replace(/\s+WITH\s+\S+/g, "");
  return flat.split(/\s+AND\s+/).map((term) =>
    term
      .split(/\s+OR\s+/)
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

/** True when every AND-term of the expression offers at least one allowed license. */
export function isLicenseAllowed(expression) {
  if (!expression) return false;
  return parseLicenseExpression(expression).every((options) =>
    options.some((id) => ALLOWED_LICENSES.has(id)),
  );
}
