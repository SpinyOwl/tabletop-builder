import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform, type NativeMenu } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function desktopWindow() {
  const shown = {
    title: "",
    menus: [] as readonly NativeMenu[],
    builds: 0,
    click: (_id: string): unknown => undefined,
  };
  const platform = {
    ...createMemoryPlatform(),
    window: {
      async setMenu(menus: readonly NativeMenu[], onItem: (id: string) => void) {
        shown.menus = menus;
        shown.click = onItem;
        shown.builds++;
      },
      async setTitle(title: string) {
        shown.title = title;
      },
    },
  };
  return { platform, shown };
}

const labels = (menu: NativeMenu | undefined) =>
  menu?.items.flatMap((e) => (e.kind === "item" ? [e.label] : []));

describe("native window", () => {
  it("shows the app commands in the menu bar instead of the ☰ button", async () => {
    const { platform, shown } = desktopWindow();
    renderApp("/", platform);
    await waitFor(() => expect(labels(shown.menus[0])).toContain("Новый проект…"));
    expect(shown.title).toBe("Tabletop Builder");
    expect(screen.queryByRole("button", { name: "Меню" })).toBeNull();
    shown.click("help.about");
    expect(await screen.findByRole("dialog", { name: "О программе" })).toBeTruthy();
  });

  it("adds the project's commands and names the project in the title", async () => {
    const { platform, shown } = desktopWindow();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    await screen.findByRole("complementary", { name: "Проект" });
    await waitFor(() => expect(labels(shown.menus[2])).toContain("Проблемы"));
    expect(shown.title).toBe("Spells — Tabletop Builder");
    shown.click("view.problems");
    expect(await screen.findByRole("region", { name: "Проблемы" })).toBeTruthy();
  });
});
