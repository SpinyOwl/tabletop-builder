import { afterEach, describe, expect, it, vi } from "vitest";
import { filterPackages, loadLicenses, type ThirdPartyPackage } from "./licenses";

const pkg = (name: string, license: string | null): ThirdPartyPackage => ({
  source: "npm",
  name,
  version: "1.0.0",
  license,
  homepage: null,
  text: null,
});

describe("filterPackages", () => {
  const packages = [
    pkg("react", "MIT"),
    pkg("lucide-react", "ISC"),
    pkg("@fontsource/noto-sans", "OFL-1.1"),
  ];

  it("keeps every package for an empty query", () => {
    expect(filterPackages(packages, "  ")).toHaveLength(3);
  });

  it("matches the name or the license, ignoring case", () => {
    expect(filterPackages(packages, "React").map((p) => p.name)).toEqual(["react", "lucide-react"]);
    expect(filterPackages(packages, "ofl").map((p) => p.name)).toEqual(["@fontsource/noto-sans"]);
  });
});

describe("loadLicenses", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads LICENSE.txt and third-party-licenses.json from the base path", async () => {
    const fetch = vi.fn((url: string) =>
      Promise.resolve(
        new Response(
          url.endsWith(".json") ? JSON.stringify({ packages: [], texts: [] }) : "FCL text",
        ),
      ),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await loadLicenses("/app/")).toEqual({
      own: "FCL text",
      thirdParty: { packages: [], texts: [] },
    });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "/app/LICENSE.txt",
      "/app/third-party-licenses.json",
    ]);
  });

  it("fails on a missing file", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(new Response("", { status: 404, statusText: "Not Found" })),
    );
    await expect(loadLicenses("/")).rejects.toThrow("404 Not Found");
  });
});
