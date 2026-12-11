import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openEditor() {
  const platform = createMemoryPlatform();
  const project = createProject("Tokens", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  await screen.findByRole("tree", { name: "Элементы" });
  const saved = async () => ((await platform.projects.load(project.id)) as Project).components[0]!;
  return { saved };
}

describe("component inspector shape", () => {
  it("switches the component to a flat hex and hides the corner radius", async () => {
    const { saved } = await openEditor();
    expect(screen.getByLabelText("Скругление")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Форма"), { target: { value: "hexFlat" } });
    await waitFor(async () =>
      expect((await saved()).shape).toEqual({ kind: "hex", orientation: "flat" }),
    );
    expect(screen.queryByLabelText("Скругление")).toBeNull();
  });
});
