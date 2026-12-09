import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { createProjectStore } from "./projectStore";

describe("project store history", () => {
  it("undoes and redoes single edits", () => {
    const store = createProjectStore(createMemoryPlatform());
    store.getState().open(createProject("A"));
    store.getState().update((d) => void (d.name = "B"));
    store.getState().update((d) => void (d.name = "C"));
    store.getState().undo();
    expect(store.getState().project?.name).toBe("B");
    store.getState().undo();
    expect(store.getState().project?.name).toBe("A");
    store.getState().redo();
    expect(store.getState().project?.name).toBe("B");
  });

  it("groups a transaction into one step and clears redo on new edits", () => {
    const store = createProjectStore(createMemoryPlatform());
    store.getState().open(createProject("A"));
    store.getState().begin();
    for (const n of ["B", "C", "D"]) store.getState().update((d) => void (d.name = n));
    store.getState().commit();
    expect(store.getState().past).toHaveLength(1);
    store.getState().undo();
    expect(store.getState().project?.name).toBe("A");
    store.getState().update((d) => void (d.name = "E"));
    expect(store.getState().future).toHaveLength(0);
  });

  it("ignores no-op updates", () => {
    const store = createProjectStore(createMemoryPlatform());
    store.getState().open(createProject("A"));
    store.getState().update((d) => {
      d.name = "A"; // same value: no patches
    });
    expect(store.getState().past).toHaveLength(0);
    expect(store.getState().status).toBe("idle");
  });
});
