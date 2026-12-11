// Builds the third-party notices: one entry per package, license texts shared.
import { isLicenseAllowed } from "./policy.mjs";

/** Packages whose license expression is outside the allowlist. */
export function findDisallowed(packages) {
  return packages.filter((pkg) => !isLicenseAllowed(pkg.license));
}

/**
 * Notices for the given packages, sorted by name. Identical license texts are
 * stored once in `texts`; each package points at its text by index (or null).
 */
export function buildNotices(packages, readText) {
  const texts = [];
  const indexOfText = new Map();
  const textIndex = (text) => {
    if (text === null) return null;
    if (!indexOfText.has(text)) indexOfText.set(text, texts.push(text) - 1);
    return indexOfText.get(text);
  };
  const entries = [...packages]
    .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
    .map((pkg) => ({
      source: pkg.source,
      name: pkg.name,
      version: pkg.version,
      license: pkg.license,
      homepage: pkg.homepage,
      text: textIndex(readText(pkg.dir)),
    }));
  return { packages: entries, texts };
}

/** The notices as one plain-text file, for installers and the download. */
export function formatNoticesText({ packages, texts }) {
  const sections = packages.map((pkg) => {
    const head = `${pkg.name} ${pkg.version} (${pkg.source}) — ${pkg.license}`;
    const link = pkg.homepage ? `\n${pkg.homepage}` : "";
    const body =
      pkg.text === null
        ? "(no license file shipped; see the license named above)"
        : texts[pkg.text];
    return `${head}${link}\n\n${body}`;
  });
  return `Third-party software in Tabletop Builder\n\n${sections.join(`\n\n${"-".repeat(72)}\n\n`)}\n`;
}
