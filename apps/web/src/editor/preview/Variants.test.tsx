import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { addVariant, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
  useEditor.getState().reset();
});

async function setup(path: (project: Project, variant: string) => string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  const base = project.components[0]!;
  const variant = addVariant(project, base.id, "Rare")!;
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}/${path(project, variant.id)}`, platform);
  const load = async () => (await platform.projects.load(project.id)) as Project;
  const title = base.face.children.find((n) => n.name === "Name")!;
  return { ...app, project, base, variant, title, load };
}

describe("template variants", () => {
  it("keeps only the variant's own edits and resets them to the base", async () => {
    const { variant: shownVariant, title, load } = await setup((_, id) => `c/${id}`);
    const variant = shownVariant.id;
    await screen.findByRole("heading", { name: "Компонент" });
    act(() => useEditor.getState().select([title.id]));
    expect(screen.getByText("Элемент как в базе.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("X"), {
      target: { value: String(title.transform.x + 4) },
    });
    await waitFor(async () =>
      expect((await load()).components.find((c) => c.id === variant)?.patches).toEqual({
        [title.id]: { "transform.x": title.transform.x + 4 },
      }),
    );
    expect((await load()).components[0]!.face.children.find((n) => n.id === title.id)).toEqual(
      title,
    );
    fireEvent.click(screen.getByRole("button", { name: "Вернуть как в базе" }));
    await waitFor(async () =>
      expect((await load()).components.find((c) => c.id === variant)?.patches).toEqual({}),
    );
  });

  it("adds a layer only to the variant and marks it in the layer list", async () => {
    const { variant, base, load } = await setup((_, id) => `c/${id}`);
    const tree = await screen.findByRole("tree", { name: "Элементы" });
    const header = screen.getByRole("button", { name: "Элементы" }).closest(".layers-head")!;
    fireEvent.click(within(header as HTMLElement).getByTitle("Вставить"));
    fireEvent.click(screen.getByRole("menuitem", { name: /Шестерня/ }));
    await waitFor(async () => {
      const patches = (await load()).components.find((c) => c.id === variant.id)!.patches;
      expect(Object.values(patches).some((p) => p.$node)).toBe(true);
    });
    expect(within(tree).getByText("добавлен здесь")).toBeTruthy();
    expect((await load()).components[0]!.face.children).toHaveLength(base.face.children.length);
  });

  it("deletes a base layer in the variant and restores it", async () => {
    const { variant, title, load } = await setup((_, id) => `c/${id}`);
    await screen.findByRole("tree", { name: "Элементы" });
    act(() => useEditor.getState().select([title.id]));
    fireEvent.keyDown(window, { key: "Delete" });
    await waitFor(async () =>
      expect((await load()).components.find((c) => c.id === variant.id)?.patches).toEqual({
        [title.id]: { $deleted: true },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Вернуть" }));
    await waitFor(async () =>
      expect((await load()).components.find((c) => c.id === variant.id)?.patches).toEqual({}),
    );
  });
});
