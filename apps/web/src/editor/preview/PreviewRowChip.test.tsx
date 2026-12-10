import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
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

async function openTemplate() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.decks[0]!.template}`, platform);
  await screen.findByRole("button", { name: "Отменить" });
  useEditor.getState().setView(4, { x: 0, y: 0 });
  const canvas = await screen.findByTestId("canvas");
  return { canvas };
}

describe("preview row", () => {
  it("fills the template with the first card of its deck", async () => {
    const { canvas } = await openTemplate();
    expect(screen.getByText("1 / 6")).toBeTruthy();
    await waitFor(() => expect(canvas.textContent).toContain("Fireball"));
  });

  it("steps through the cards and wraps around", async () => {
    const { canvas } = await openTemplate();
    fireEvent.click(screen.getByTitle("Следующая карта"));
    fireEvent.click(screen.getByTitle("Следующая карта"));
    expect(screen.getByText("3 / 6")).toBeTruthy();
    await waitFor(() => expect(canvas.textContent).toContain("Heal"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    fireEvent.click(screen.getByTitle("Предыдущая карта"));
    expect(screen.getByText("6 / 6")).toBeTruthy();
  });

  it("shows the bare template without data", async () => {
    const { canvas } = await openTemplate();
    fireEvent.change(screen.getByLabelText("Колода для просмотра"), { target: { value: "" } });
    expect(screen.queryByText("1 / 6")).toBeNull();
    await waitFor(() => expect(canvas.textContent).not.toContain("Fireball"));
  });
});
