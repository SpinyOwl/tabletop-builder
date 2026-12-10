import { describe, expect, it } from "vitest";
import { createProject, type Asset } from "@ttb/core";
import type { AssetStore } from "@ttb/platform";
import { assetDataUrls } from "./assetUrls";

const asset = (id: string, kind: Asset["kind"], mime: string): Asset => ({
  id,
  name: id,
  mime,
  size: 3,
  kind,
});

const store = (files: Record<string, Uint8Array>): AssetStore => ({
  get: async (id) => files[id],
  put: () => Promise.resolve(),
  has: async (id) => id in files,
});

describe("assetDataUrls", () => {
  it("encodes stored images and skips fonts and missing files", async () => {
    const project = {
      ...createProject("p"),
      assets: [
        asset("img", "image", "image/png"),
        asset("font", "font", "font/woff2"),
        asset("gone", "image", "image/png"),
      ],
    };
    const urls = await assetDataUrls(
      project,
      store({ img: new Uint8Array([1, 2, 3]), font: new Uint8Array([4]) }),
    );
    expect([...urls]).toEqual([["img", "data:image/png;base64,AQID"]]);
  });
});
