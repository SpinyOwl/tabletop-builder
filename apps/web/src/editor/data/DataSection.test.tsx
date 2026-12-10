import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, walk, type Node, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

function nodeNamed(project: Project, name: string): Node {
  let found: Node | undefined;
  walk(project.components[0]!.face, (n) => {
    if (n.name === name) found = n;
  });
  return found!;
}

async function selectLayer(name: string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("heading", { name: "Компонент" });
  act(() => useEditor.getState().select([nodeNamed(project, name).id]));
  const saved = async () => nodeNamed((await platform.projects.load(project.id)) as Project, name);
  return { saved, data: () => within(screen.getByRole("group", { name: "Текст" })) };
}

describe("inspector data section", () => {
  it("shows a column binding and switches its column", async () => {
    const { saved, data } = await selectLayer("Name");
    expect((data().getByLabelText("Откуда значение") as HTMLSelectElement).value).toBe("column");
    fireEvent.change(data().getByLabelText("Колонка"), { target: { value: "Text" } });
    await waitFor(async () =>
      expect((await saved()).bind.text).toEqual({ kind: "template", template: "{{Text}}" }),
    );
  });

  it("turns a binding into a template, an expression or nothing", async () => {
    const { saved, data } = await selectLayer("Name");
    const kind = () => data().getByLabelText("Откуда значение");
    fireEvent.change(kind(), { target: { value: "template" } });
    fireEvent.change(data().getByLabelText("Шаблон"), { target: { value: "{{Name}} ({{Cost}})" } });
    await waitFor(async () =>
      expect((await saved()).bind.text).toEqual({
        kind: "template",
        template: "{{Name}} ({{Cost}})",
      }),
    );
    fireEvent.change(kind(), { target: { value: "expr" } });
    expect(data().getByLabelText("Выражение")).toBeTruthy();
    fireEvent.change(kind(), { target: { value: "none" } });
    await waitFor(async () => expect((await saved()).bind.text).toBeUndefined());
  });

  it("shows a layer only when its condition holds", async () => {
    const { saved } = await selectLayer("Cost");
    fireEvent.click(screen.getByRole("button", { name: "Данные" }));
    const section = screen.getByRole("heading", { name: /Данные/ }).closest("section")!;
    fireEvent.click(within(section).getByRole("button", { name: "Условие" }));
    await waitFor(async () =>
      expect((await saved()).bind.visible).toEqual({
        kind: "when",
        combine: "and",
        conditions: [{ field: "Name", op: "eq" }],
      }),
    );
  });
});
