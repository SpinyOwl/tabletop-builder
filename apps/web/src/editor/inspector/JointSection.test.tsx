import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";
import { parseStart } from "../parts/partActions";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openPart() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  const tree = await screen.findByRole("tree", { name: "Элементы" });
  fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Добавить взаимодействие" }));
}

describe("joint section", () => {
  it("edits a dial: fastener, stops and the test slider", async () => {
    await openPart();
    expect((screen.getByLabelText("Тип") as HTMLSelectElement).value).toBe("rotate");
    expect(screen.getByRole("spinbutton", { name: "Шагов" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Крепление"), { target: { value: "none" } });
    expect(screen.queryByLabelText("Отверстие Ø")).toBeNull();
    fireEvent.change(screen.getByLabelText("Крепление"), { target: { value: "grommet" } });
    expect(screen.getByLabelText("Отверстие Ø").getAttribute("placeholder")).toBe("5");

    fireEvent.click(screen.getByLabelText("Упоры"));
    expect(screen.getByLabelText("До")).toBeTruthy();

    const slider = screen.getByRole("slider", { name: "Проверить движение" });
    fireEvent.change(slider, { target: { value: "3" } });
    expect(Object.values(useEditor.getState().jointValues)).toEqual([3]);
  });

  it("switches to a slide and to no motion", async () => {
    await openPart();
    fireEvent.change(screen.getByLabelText("Тип"), { target: { value: "slide" } });
    expect(screen.getByLabelText("Конец X")).toBeTruthy();
    expect(screen.queryByLabelText("Крепление")).toBeNull();
    fireEvent.change(screen.getByLabelText("Тип"), { target: { value: "none" } });
    expect(screen.queryByRole("slider", { name: "Проверить движение" })).toBeNull();
    const parts = screen.getByRole("list", { name: "Взаимодействия" });
    expect(within(parts).getByText("без движения")).toBeTruthy();
  });

  it("toggles hidden parts from the parts panel", async () => {
    await openPart();
    fireEvent.click(screen.getByRole("button", { name: "Показывать скрытые части" }));
    expect(useEditor.getState().showHiddenParts).toBe(false);
  });
});

describe("parseStart", () => {
  it("keeps numbers as numbers and fields as templates", () => {
    expect(parseStart(" 3 ")).toBe(3);
    expect(parseStart("{{Health}}")).toBe("{{Health}}");
    expect(parseStart("")).toBeUndefined();
  });
});
