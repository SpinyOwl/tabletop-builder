import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, findNode, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { insertFromToolbar } from "../../test/insertMenu";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor(prepare?: (p: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.templates[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Элементы" });
  const savedFace = async () =>
    sideRoot(((await platform.projects.load(project.id)) as Project).templates[0]!, "face")!;
  return { savedFace };
}

const layers = () =>
  within(screen.getByRole("tree", { name: "Элементы" })).getAllByRole("treeitem");

describe("node inspector", () => {
  it("opens for every node type", async () => {
    await openEditor();
    for (const name of ["Шестерня", "Сетка", "Повтор"]) {
      insertFromToolbar(name);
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
    insertFromToolbar("Текст по дуге");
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

  it("links an html block to a markup and gives it CSS variables", async () => {
    const { savedFace } = await openEditor((p) =>
      p.markups.push({ id: "mk1", name: "Spell", html: "<b/>", folder: undefined }),
    );
    insertFromToolbar("HTML-блок");
    const [id] = useEditor.getState().selection;
    expect(screen.getByLabelText("Ширина")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Разметка"), { target: { value: "mk1" } });
    expect(screen.getByRole("link", { name: "Открыть код" }).getAttribute("href")).toMatch(
      /\/m\/mk1$/,
    );
    fireEvent.change(screen.getByLabelText("Новая CSS-переменная"), {
      target: { value: "accent" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Добавить переменную" }));
    await waitFor(async () => {
      const node = findNode(await savedFace(), id!);
      expect(node?.type === "html" && node.markup).toBe("mk1");
      expect(node?.type === "html" && node.vars).toEqual({ "--accent": "" });
    });
  });

  it("makes a layer next to a repeat its content", async () => {
    const { savedFace } = await openEditor();
    insertFromToolbar("Повтор");
    const [repeatId] = useEditor.getState().selection;
    const content = screen.getByLabelText<HTMLSelectElement>("Слой");
    const frame = [...content.options].find((o) => o.text === "Frame")!;
    fireEvent.change(content, { target: { value: frame.value } });
    await waitFor(async () => {
      const face = await savedFace();
      const repeat = findNode(face, repeatId!);
      expect(repeat?.type === "repeat" && repeat.child.name).toBe("Frame");
      expect(face.children.some((n) => n.name === "Frame")).toBe(false);
    });
  });

  it("sets the tracking of a text layer", async () => {
    const { savedFace } = await openEditor();
    fireEvent.click(layers().find((l) => l.textContent?.includes("Name"))!);
    const [id] = useEditor.getState().selection;
    const tracking = screen.getByLabelText("Трекинг");
    fireEvent.focus(tracking);
    fireEvent.change(tracking, { target: { value: "0.3" } });
    fireEvent.blur(tracking);
    await waitFor(async () => {
      const node = findNode(await savedFace(), id!);
      expect(node?.type === "text" && node.textStyle.letterSpacing).toBe(0.3);
    });
  });
});

describe("print guide layers", () => {
  it("adds a shape outline that follows the template and moves by its offset", async () => {
    const { savedFace } = await openEditor();
    insertFromToolbar("Контур формы");
    const [id] = useEditor.getState().selection;
    const outline = async () => findNode(await savedFace(), id!) as { d: string } | undefined;
    await waitFor(async () => expect((await outline())?.d).toMatch(/^M/));
    const before = (await outline())!.d;
    const offset = screen.getByLabelText("Отступ от края");
    fireEvent.focus(offset);
    fireEvent.change(offset, { target: { value: "-4" } });
    fireEvent.blur(offset);
    await waitFor(async () => expect((await outline())?.d).not.toBe(before));
  });

  it("inserts a fold line, then makes it a longer cut line", async () => {
    const { savedFace } = await openEditor();
    insertFromToolbar("Линия сгиба");
    const [id] = useEditor.getState().selection;
    expect(screen.getByRole("heading", { name: "Линия сгиба" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Вид"), { target: { value: "cut" } });
    const length = screen.getByLabelText("Длина");
    fireEvent.focus(length);
    fireEvent.change(length, { target: { value: "60" } });
    fireEvent.blur(length);
    await waitFor(async () =>
      expect(findNode(await savedFace(), id!)).toMatchObject({ kind: "cut", d: "M0 0H60" }),
    );
  });
});
