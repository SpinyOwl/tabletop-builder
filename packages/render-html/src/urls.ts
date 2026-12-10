import type { IssueList, MarkupContext, MarkupSources } from "./context";

const SCHEME_OR_PROTOCOL_RELATIVE = /^\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const ASSET_PREFIX = "assets/";
const CSS_URL = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
const CSS_IMPORT = /@import[^;]*;?/gi;

/** A URL that would leave the project: any scheme except data:, or //host. */
export function isExternal(url: string): boolean {
  return SCHEME_OR_PROTOCOL_RELATIVE.test(url) && !/^\s*data:/i.test(url);
}

function decode(name: string): string {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/**
 * URL of a project asset written as `assets/<file name>`, a bare file name
 * (e.g. a table cell) or an asset id. undefined when nothing matches.
 */
export function assetUrl(
  ref: string,
  sources: MarkupSources,
  ctx: MarkupContext,
): string | undefined {
  const trimmed = ref.trim();
  const name = decode(
    trimmed.startsWith(ASSET_PREFIX) ? trimmed.slice(ASSET_PREFIX.length) : trimmed,
  );
  const asset = sources.assets.find((a) => a.id === name || a.name === name);
  return asset ? ctx.assetHref(asset.id) : undefined;
}

/**
 * Resolves a src/href value: data: stays, project assets become their URL,
 * anything external or unknown is dropped (undefined) and reported.
 */
export function resolveUrl(
  url: string,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): string | undefined {
  if (/^\s*data:/i.test(url) || url.startsWith("#")) return url;
  if (isExternal(url)) {
    issues.add("externalResource", url);
    return undefined;
  }
  if (!url.trim()) return undefined;
  const resolved = assetUrl(url, sources, ctx);
  if (!resolved) issues.add("missingAsset", url);
  return resolved;
}

/** CSS with url() resolved like attributes and @import removed. */
export function resolveCssUrls(
  css: string,
  sources: MarkupSources,
  ctx: MarkupContext,
  issues: IssueList,
): string {
  const withoutImports = css.replace(CSS_IMPORT, (rule) => {
    issues.add("externalResource", rule.trim());
    return "";
  });
  return withoutImports.replace(CSS_URL, (_match, _quote: string, url: string) => {
    const resolved = resolveUrl(url, sources, ctx, issues);
    return resolved ? `url("${resolved}")` : "none";
  });
}
