import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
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
  usePreviewRows.setState({ picks: {}, cardOnly: false });
});

async function editThirdCard() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const template = project.components[0]!;
  const title = template.face.children.find((n) => n.name === "Name")!;
  renderApp(`/p/${project.id}/c/${template.id}`, platform);
  await screen.findByRole("heading", { name: "Компонент" });
  fireEvent.change(screen.getByLabelText("Колода для просмотра"), {
    target: { value: project.decks[0]!.id },
  });
  fireEvent.click(screen.getByTitle("Следующая карта"));
  fireEvent.click(screen.getByTitle("Следующая карта"));
  fireEvent.click(screen.getByRole("button", { name: "Только эта карта" }));
  act(() => useEditor.getState().select([title.id]));
  const load = async () => (await platform.projects.load(project.id)) as Project;
  const row = project.tables[0]!.rows[1]!.id;
  return { load, title, row, x: title.transform.x };
}

describe("this card only", () => {
  it("stores the card's own edit in its deck and leaves the template alone", async () => {
    const { load, title, row, x } = await editThirdCard();
    fireEvent.change(screen.getByLabelText("X"), { target: { value: String(x + 5) } });
    await waitFor(async () =>
      expect((await load()).decks[0]!.overrides).toEqual({
        [row]: { [title.id]: { "transform.x": x + 5 } },
      }),
    );
    const saved = (await load()).components[0]!.face.children.find((n) => n.id === title.id)!;
    expect(saved.transform.x).toBe(x);
    expect(screen.getByText("изменено: transform.x")).toBeTruthy();
  });

  it("resets the layer to the template", async () => {
    const { load, x } = await editThirdCard();
    fireEvent.change(screen.getByLabelText("X"), { target: { value: String(x + 5) } });
    fireEvent.click(await screen.findByRole("button", { name: "Сбросить к шаблону" }));
    await waitFor(async () => expect((await load()).decks[0]!.overrides).toEqual({}));
    expect(screen.getByText("У элемента нет своих правок на этой карте.")).toBeTruthy();
  });
});
