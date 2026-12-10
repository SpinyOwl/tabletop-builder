import { describe, expect, it, vi } from "vitest";
import { createMemoryPlatform } from "@ttb/platform";
import { createPlatform } from "./createPlatform";

const web = createMemoryPlatform();
const desktop = { ...createMemoryPlatform(), kind: "desktop" as const };
vi.mock("@ttb/platform/web", () => ({ createWebPlatform: () => web }));
vi.mock("@ttb/platform/desktop", () => ({ createDesktopPlatform: () => desktop }));

describe("createPlatform", () => {
  it("uses the web platform outside Tauri", async () => {
    expect(await createPlatform({})).toBe(web);
  });

  it("loads the desktop platform inside Tauri", async () => {
    expect(await createPlatform({ __TAURI_INTERNALS__: {} })).toBe(desktop);
  });
});
