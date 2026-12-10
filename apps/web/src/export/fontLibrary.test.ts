/// <reference types="node" />
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { builtinFiles } from "./builtinFonts";
import { loadFontLibrary } from "./fontLibrary";

const notoFiles = join(
  dirname(createRequire(import.meta.url).resolve("@fontsource/noto-serif/package.json")),
  "files",
);

describe("builtinFiles", () => {
  it("lists every script subset at the nearest bundled weight", () => {
    const files = builtinFiles({ family: "noto sans", weight: 450, italic: false });
    expect(files.length).toBeGreaterThanOrEqual(4);
    expect(new Set(files.map((f) => f.weight))).toEqual(new Set([400]));
  });

  it("uses upright files for a family without italics, none for unknown ones", () => {
    const mono = builtinFiles({ family: "Noto Sans Mono", weight: 400, italic: true });
    expect(mono.length).toBeGreaterThan(0);
    expect(mono.every((f) => !f.italic)).toBe(true);
    expect(builtinFiles({ family: "Comic", weight: 400, italic: false })).toEqual([]);
  });
});

describe("loadFontLibrary", () => {
  it("loads each file once and reports families without files", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("p");
    project.fonts = [
      { family: "Hand", asset: "a1", source: "upload", weight: 400, style: "normal" },
    ];
    await platform.assets.put("a1", new Uint8Array([0, 1, 2]));
    const load = vi.fn(async () => new Uint8Array([9]));
    const { missing } = await loadFontLibrary(
      project,
      [
        { family: "Noto Sans", weight: 400, italic: false },
        { family: "Hand", weight: 400, italic: false },
        { family: "System UI", weight: 400, italic: false },
      ],
      platform,
      load,
    );
    const subsets = builtinFiles({ family: "Noto Sans", weight: 400, italic: false }).length;
    expect(load).toHaveBeenCalledTimes(subsets);
    // fake bytes can't be parsed, so even uploaded "Hand" counts as missing
    expect(missing).toEqual(["Noto Sans", "Hand", "System UI"]);
  });

  it("takes families neither bundled nor uploaded from the system", async () => {
    const memory = createMemoryPlatform();
    const georgia = new Uint8Array(
      readFileSync(join(notoFiles, "noto-serif-latin-400-normal.woff")),
    );
    const asked: string[] = [];
    const platform = {
      ...memory,
      fonts: {
        ...memory.fonts,
        async loadSystemFont(face: { family: string }) {
          asked.push(face.family);
          return face.family === "Georgia"
            ? { bytes: georgia, postscriptName: "Georgia" }
            : undefined;
        },
      },
    };
    const { missing, library } = await loadFontLibrary(
      createProject("p"),
      [
        { family: "Georgia", weight: 400, italic: false },
        { family: "Georgia", weight: 400, italic: false },
        { family: "Nowhere", weight: 400, italic: false },
      ],
      platform,
      async () => new Uint8Array([9]),
    );
    expect(asked).toEqual(["Georgia", "Nowhere"]);
    expect(library.has("Georgia")).toBe(true);
    expect(missing).toEqual(["Nowhere"]);
  });
});
