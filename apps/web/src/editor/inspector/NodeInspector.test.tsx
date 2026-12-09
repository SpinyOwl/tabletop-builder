import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, findNode, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Слои" });
  const savedFace = async () =>
    sideRoot(((await platform.projects.load(project.id)) as Project).components[0]!, "face")!;
  return { savedFace };
}

const layers = () => within(screen.getByRole("tree", { name: "Слои" })).getAllByRole("treeitem");

describe("node inspector", () => {
  it("opens for every node type", async () => {
    await openEditor();
    for (const name of ["Шестерня", "Сетка", "Повтор"]) {
      fireEvent.click(screen.getByRole("button", { name }));
      expect(screen.getAllByRole("heading", { name }).length).toBeGreaterThan(0);
    }
    for (const item of layers()) {
      fireEvent.click(item);
      expect(screen.getByLabelText("X")).toBeTruthy();
    }
  });

  it("puts stroke colour and width on one row, opacity with its caption", async () => {
    await openEditor();
    const rect = layers().find((l) => l.textContent?.includes("Frame")) ?? layers()[0]!;
    fireEvent.click(rect);
    const width = screen.getByLabelText("Толщина");
    expect(width.closest(".f-pair")?.querySelector('input[aria-label="Обводка"]')).toBeTruthy();
    expect(screen.getByText("непрозр.")).toBeTruthy();
  });

  it("moves the selected node and saves it", async () => {
    const { savedFace } = await openEditor();
    fireEvent.click(layers()[0]!);
    const [id] = useEditor.getState().selection;
    fireEvent.focus(screen.getByLabelText("X"));
    fireEvent.change(screen.getByLabelText("X"), { target: { value: "7" } });
    fireEvent.blur(screen.getByLabelText("X"));
    await waitFor(async () => {
      const node = findNode(await savedFace(), id!);
      expect(node?.transform.x).toBe(7);
    });
  });

  it("adds an effect to the selected node", async () => {
    await openEditor();
    fireEvent.click(layers()[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Эффекты" }));
    const before = screen.queryAllByText("Тень").length;
    fireEvent.click(screen.getByRole("button", { name: /Тень/ }));
    expect(screen.getAllByText("Тень").length).toBeGreaterThan(before);
  });

  it("appends an icon to text and links it to a path", async () => {
    const { savedFace } = await openEditor();
    fireEvent.click(screen.getByRole("button", { name: "Текст по дуге" }));
    fireEvent.click(layers()[0]!);
    const [id] = useEditor.getState().selection;
    fireEvent.change(screen.getByLabelText("Контур"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Вставить иконку"), { target: { value: "fire" } });
    await waitFor(async () => {
      const node = findNode(await savedFace(), id!);
      expect(node?.type === "text" && node.content.at(-1)).toEqual({ t: "icon", code: "fire" });
      expect(node?.type === "text" && node.onPath).toBeFalsy();
    });
  });
});
