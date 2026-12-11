import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { useEditor } from "../editor/editorStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
  useEditor.getState().reset();
});

async function open(
  preset: "dial" | "deck",
  path: (p: ReturnType<typeof createProject>) => string,
) {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", preset);
  await platform.projects.save(project);
  const app = renderApp(path(project), platform);
  return { project, router: app.router };
}

describe("play entry points", () => {
  it("opens Play from the editor button and with F5", async () => {
    const { project, router } = await open("dial", (p) => `/p/${p.id}/c/${p.components[0]!.id}`);
    const card = project.components[0]!;
    fireEvent.click(await screen.findByRole("button", { name: /Играть/ }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/p/${project.id}/play/${card.id}`),
    );

    await router.navigate(`/p/${project.id}/c/${card.id}`);
    await screen.findByRole("button", { name: /Играть/ });
    fireEvent.keyDown(window, { key: "F5" });
    await waitFor(() => expect(router.state.location.pathname).toMatch("/play/"));
  });

  it("offers no Play for a card without moving parts", async () => {
    await open("deck", (p) => `/p/${p.id}/c/${p.components[0]!.id}`);
    await screen.findByRole("tree", { name: "Элементы" });
    expect(screen.queryByRole("button", { name: /Играть/ })).toBeNull();
  });

  it("plays a deck card from its menu, on that card's row", async () => {
    const { project, router } = await open("dial", (p) => `/p/${p.id}/d/${p.decks[0]!.id}`);
    const rogue = await within(await screen.findByRole("listbox")).findByRole("option", {
      name: "Rogue",
    });
    fireEvent.contextMenu(rogue, { clientX: 40, clientY: 50 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Играть" }));
    await waitFor(() =>
      expect(router.state.location.search).toBe(`?row=${project.tables[0]!.rows[1]!.id}`),
    );
    expect(router.state.location.pathname).toMatch("/play/");
  });
});
