import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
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

describe("track inspector", () => {
  it("inserts a track whose edge fixes the number of spaces", async () => {
    const saved = await insertTrack();
    expect((screen.getByLabelText("Клеток", { selector: "input" }) as HTMLInputElement).value).toBe(
      "20",
    );
    fireEvent.change(screen.getByLabelText("Форма клетки"), { target: { value: "circle" } });
    await waitFor(async () =>
      expect(await saved()).toMatchObject({ type: "track", shape: "circle" }),
    );
  });

  it("starts a custom path with a curve across the box", async () => {
    const saved = await insertTrack();
    fireEvent.change(screen.getByLabelText("Путь дорожки", { selector: "select" }), {
      target: { value: "custom" },
    });
    await waitFor(async () =>
      expect(await saved()).toMatchObject({ path: "custom", d: "M5 55 C5 5 55 55 55 5" }),
    );
    expect(screen.getByLabelText("Путь (SVG)")).toBeTruthy();
  });

  it("gives one picked space its own text", async () => {
    const saved = await insertTrack();
    const trackId = useEditor.getState().selection[0]!;
    act(() => useEditor.getState().setActiveSpace({ trackId, index: 3 }));
    fireEvent.change(await screen.findByLabelText("Подпись вместо числа"), {
      target: { value: "Старт" },
    });
    await waitFor(async () => expect((await saved()).labels).toEqual(["", "", "", "Старт"]));
    expect(screen.getByRole("heading", { name: "Клетка 3" })).toBeTruthy();
  });
});
