import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";
import { usePreviewRows } from "./previewRowStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
  usePreviewRows.setState({ picks: {} });
});

async function openTemplate(prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.decks[0]!.template}`, platform);
  await screen.findByRole("button", { name: "Отменить" });
  useEditor.getState().setView(4, { x: 0, y: 0 });
  const canvas = await screen.findByTestId("canvas");
  const pickDeck = (id = project.decks[0]!.id) =>
    fireEvent.change(screen.getByLabelText("Колода для просмотра"), { target: { value: id } });
  return { canvas, pickDeck };
}

describe("preview row", () => {
  it("sits in the data bar under the canvas, not with the tools on top", async () => {
    const { canvas } = await openTemplate();
    const data = screen.getByRole("toolbar", { name: "Данные" });
    expect(within(data).getByLabelText("Колода для просмотра")).toBeTruthy();
    const order = canvas.compareDocumentPosition(data);
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("says so when no deck uses the template", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    const template = project.decks[0]!.template;
    project.decks.length = 0;
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/c/${template}`, platform);
    const data = await screen.findByRole("toolbar", { name: "Данные" });
    expect(data.textContent).toContain("Шаблон не входит ни в одну колоду");
  });

  it("opens the bare template with its fields as written", async () => {
    const { canvas } = await openTemplate();
    expect(screen.queryByText("1 / 6")).toBeNull();
    expect(screen.queryByRole("list", { name: "Карты колоды" })).toBeNull();
    await waitFor(() => expect(canvas.textContent).toContain("{{Name}}"));
  });

  it("fills the template with the first card of the picked deck", async () => {
    const { canvas, pickDeck } = await openTemplate();
    pickDeck();
    expect(screen.getByText("1 / 6")).toBeTruthy();
    await waitFor(() => expect(canvas.textContent).toContain("Fireball"));
  });

  it("steps through the cards and wraps around", async () => {
    const { canvas, pickDeck } = await openTemplate();
    pickDeck();
    fireEvent.click(screen.getByTitle("Следующая карта"));
    fireEvent.click(screen.getByTitle("Следующая карта"));
    expect(screen.getByText("3 / 6")).toBeTruthy();
    await waitFor(() => expect(canvas.textContent).toContain("Heal"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    expect(screen.getByText("6 / 6")).toBeTruthy();
  });

  it("goes back to the bare template", async () => {
    const { canvas, pickDeck } = await openTemplate();
    pickDeck();
    await waitFor(() => expect(canvas.textContent).toContain("Fireball"));
    pickDeck("");
    expect(screen.queryByText("1 / 6")).toBeNull();
    await waitFor(() => expect(canvas.textContent).not.toContain("Fireball"));
  });

  it("lists the deck's cards under the canvas and previews the clicked one", async () => {
    const { canvas, pickDeck } = await openTemplate((project) => {
      const table = project.tables[0]!;
      const text = table.columns.find((c) => c.name === "Text")!;
      table.rows[2]!.cells[text.id] = "Endless words. ".repeat(300);
    });
    pickDeck();
    const strip = screen.getByRole("list", { name: "Карты колоды" });
    const thumbs = within(strip).getAllByRole("button");
    expect(thumbs).toHaveLength(6);
    expect(thumbs[0]!.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(strip).getByRole("button", { name: "#6" }));
    expect(screen.getByText("6 / 6")).toBeTruthy();
    await waitFor(() => expect(canvas.textContent).toMatch(/Ice\s*wall/));
    await waitFor(() =>
      expect(within(strip).getAllByTitle(/У карты есть проблемы/)).toHaveLength(1),
    );
  });
});
