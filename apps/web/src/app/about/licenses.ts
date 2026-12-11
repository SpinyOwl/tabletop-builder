/** Copyright line of the app, shown in About. */
export const COPYRIGHT = "© 2026 SpinyOwl";
/** The app's own license (see LICENSE in the repository). */
export const APP_LICENSE = "FCL-1.0-MIT";

/** One dependency from third-party-licenses.json, written by scripts/third-party-licenses.mjs. */
export interface ThirdPartyPackage {
  source: "npm" | "crate";
  name: string;
  version: string;
  license: string | null;
  homepage: string | null;
  /** Index into `ThirdPartyLicenses.texts`, or null when the package ships no license file. */
  text: number | null;
}

export interface ThirdPartyLicenses {
  packages: ThirdPartyPackage[];
  texts: string[];
}

export interface Licenses {
  /** Text of the app's own LICENSE. */
  own: string;
  thirdParty: ThirdPartyLicenses;
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response;
}

/** Loads the app's license and the third-party notices that the build puts next to index.html. */
export async function loadLicenses(base: string = import.meta.env.BASE_URL): Promise<Licenses> {
  const [own, thirdParty] = await Promise.all([
    fetchOk(`${base}LICENSE.txt`).then((r) => r.text()),
    fetchOk(`${base}third-party-licenses.json`).then(
      (r) => r.json() as Promise<ThirdPartyLicenses>,
    ),
  ]);
  return { own, thirdParty };
}

/** Packages whose name or license contains the query, ignoring case. */
export function filterPackages(packages: ThirdPartyPackage[], query: string): ThirdPartyPackage[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return packages;
  return packages.filter(
    (pkg) =>
      pkg.name.toLowerCase().includes(needle) || (pkg.license ?? "").toLowerCase().includes(needle),
  );
}
