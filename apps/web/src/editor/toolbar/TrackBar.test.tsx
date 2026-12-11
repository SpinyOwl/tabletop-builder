import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project, type TrackNode } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { insertFromToolbar } from "../../test/insertMenu";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function insertTrack() {
  const platform = createMemoryPlatform();
  const project = createProject("Score", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Элементы" });
  insertFromToolbar("Дорожка");
  await screen.findByLabelText("Путь дорожки", { selector: "select" });
  return async () => {
    const saved = (await platform.projects.load(project.id)) as Project;
    return sideRoot(saved.components[0]!, "face")!.children.at(-1) as TrackNode;
  };
}

const bar = () => within(screen.getByRole("toolbar", { name: "Панель инструмента" }));
const stepper = (name: string) => within(bar().getByRole("group", { name }));

describe("track tool bar", () => {
  it("shows the selected track and switches its path", async () => {
    const saved = await insertTrack();
    expect(bar().getByText("Двойной клик по клетке — подпись")).toBeTruthy();
    expect(bar().getByRole("button", { name: "По краю" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(stepper("Клеток").getByRole("button", { name: "Больше" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent.click(bar().getByRole("button", { name: "Свой путь" }));
    await waitFor(async () =>
      expect(await saved()).toMatchObject({ path: "custom", d: "M5 55 C5 5 55 55 55 5" }),
    );
    act(() => useEditor.getState().select([]));
    expect(screen.queryByRole("toolbar", { name: "Панель инструмента" })).toBeNull();
  });

  it("steps the number of spaces and the highlight", async () => {
    const saved = await insertTrack();
    fireEvent.click(bar().getByRole("button", { name: "Змейка" }));
    await waitFor(async () => expect((await saved()).path).toBe("snake"));
    const count = (await saved()).count;
    fireEvent.click(stepper("Клеток").getByRole("button", { name: "Больше" }));
    await waitFor(async () => expect((await saved()).count).toBe(count + 1));
    const every = stepper("Выделять каждую");
    const highlight = (await saved()).highlightEvery;
    fireEvent.click(every.getByRole("button", { name: "Больше" }));
    await waitFor(async () => expect((await saved()).highlightEvery).toBe(highlight + 1));
  });

  it("labels a double-clicked space in place: Enter saves, Esc cancels", async () => {
    const saved = await insertTrack();
    const trackId = useEditor.getState().selection[0]!;
    act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
    const canvas = await screen.findByTestId("canvas");
    act(() => useEditor.getState().setActiveSpace({ trackId, index: 3 }));
    fireEvent.doubleClick(canvas);
    const input = screen.getByRole("textbox", { name: "Клетка 3" });
    fireEvent.change(input, { target: { value: "Старт" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(async () => expect((await saved()).labels).toEqual(["", "", "", "Старт"]));
    expect(screen.queryByRole("textbox", { name: "Клетка 3" })).toBeNull();

    fireEvent.doubleClick(canvas);
    const again = screen.getByRole("textbox", { name: "Клетка 3" }) as HTMLInputElement;
    expect(again.value).toBe("Старт");
    fireEvent.change(again, { target: { value: "Финиш" } });
    fireEvent.keyDown(again, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "Клетка 3" })).toBeNull();
    expect((await saved()).labels).toEqual(["", "", "", "Старт"]);
  });
});
