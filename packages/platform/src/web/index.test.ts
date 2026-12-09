import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { createIdbProjectStore } from "./index";

describe("IndexedDB project store", () => {
  it("saves, lists by recency, loads and removes", async () => {
    const store = createIdbProjectStore("test-" + Math.random());
    const a = { ...createProject("A"), updatedAt: "2026-01-01T00:00:00.000Z" };
    const b = { ...createProject("B", "deck"), updatedAt: "2026-02-01T00:00:00.000Z" };
    await store.save(a);
    await store.save(b);
    expect((await store.list()).map((s) => s.name)).toEqual(["B", "A"]);
    expect((await store.list())[0]).toMatchObject({ decks: 1, components: 1 });
    expect(await store.load(b.id)).toEqual(b);
    await store.remove(a.id);
    expect((await store.list()).map((s) => s.name)).toEqual(["B"]);
    expect(await store.load(a.id)).toBeUndefined();
  });

  it("stores assets by id", async () => {
    const store = createIdbProjectStore("test-" + Math.random());
    await store.assets.put("x", new Uint8Array([9]));
    expect(await store.assets.has("x")).toBe(true);
    expect(await store.assets.get("x")).toEqual(new Uint8Array([9]));
    expect(await store.assets.has("y")).toBe(false);
  });
});
