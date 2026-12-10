import { describe, expect, it, vi } from "vitest";
import type { OpenRequest } from "../index";
import { fakeDesktopApi } from "./test/fakeApi";
import { createDesktopOpens } from "./opens";

describe("desktop open requests", () => {
  it("hands over paths queued before and after subscribing", async () => {
    const files = new Map([["C:\\Downloads\\Duel.ttb", new Uint8Array([1])]]);
    const { api, requestOpen } = fakeDesktopApi(files);
    requestOpen("C:\\Downloads\\Duel.ttb");
    const seen: OpenRequest[] = [];
    const stop = createDesktopOpens(api).subscribe((r) => seen.push(r));
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]).toEqual({
      kind: "projectFile",
      name: "Duel.ttb",
      data: new Uint8Array([1]),
      beside: { id: "C:\\Downloads/Duel", name: "Duel" },
    });
    requestOpen("/home/a/games/market");
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]).toEqual({
      kind: "folder",
      folder: { id: "/home/a/games/market", name: "market" },
    });
    stop();
  });
});
