import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { CARD_SIZES, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";
import { useEditor } from "./editorStore";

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
  await screen.findByRole("heading", { name: "Компонент" });
  const saved = async () => ((await platform.projects.load(project.id)) as Project).components[0]!;
  return { saved };
}

describe("component inspector", () => {
  it("renames the component and changes its bleed", async () => {
    const { saved } = await openEditor();
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Front" } });
    fireEvent.change(screen.getByLabelText("Вылет"), { target: { value: "2" } });
    await waitFor(async () => expect(await saved()).toMatchObject({ name: "Front", bleed: 2 }));
  });

  it("applies a size preset and falls back to custom on manual size", async () => {
    const { saved } = await openEditor();
    const target = CARD_SIZES[1]!;
    fireEvent.change(screen.getByLabelText("Формат"), { target: { value: target.id } });
    await waitFor(async () =>
      expect(await saved()).toMatchObject({ width: target.width, height: target.height }),
    );
    fireEvent.change(screen.getByLabelText("Ширина"), { target: { value: "77" } });
    expect((screen.getByLabelText("Формат") as HTMLSelectElement).value).toBe("custom");
  });
});
