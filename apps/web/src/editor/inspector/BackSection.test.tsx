import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createComponent, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openTemplate(edit?: (p: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  project.components.push(
    createComponent("card", { id: "back", name: "Green back" }),
    createComponent("card", { id: "wide", name: "Wide", width: 88, height: 63 }),
    createComponent("token", { id: "tok", name: "Coin" }),
  );
  edit?.(project);
  await platform.projects.save(project);
  const id = project.components[0]!.id;
  renderApp(`/p/${project.id}/c/${id}`, platform);
  await screen.findByRole("tree", { name: "Элементы" });
  const saved = async () =>
    ((await platform.projects.load(project.id)) as Project).components.find((c) => c.id === id)!;
  return { saved };
}

const select = () => screen.getByLabelText<HTMLSelectElement>("Рубашка");
const option = (label: string) =>
  [...select().options].find((o) => o.textContent === label) ?? null;

describe("component back section", () => {
  it("offers fitting backs and greys out the rest with a reason", async () => {
    await openTemplate();
    expect(option("Green back")?.disabled).toBe(false);
    expect(option("Wide — другой размер")?.disabled).toBe(true);
    expect(option("Coin")).toBeNull();
  });

  it("links a shared back and opens it from the editor", async () => {
    const { saved } = await openTemplate();
    fireEvent.change(select(), { target: { value: "back" } });
    await waitFor(async () => expect((await saved()).sharedBack).toBe("back"));
    fireEvent.click(await screen.findByRole("button", { name: "Рубашка «Green back» ↗" }));
    expect(await screen.findByDisplayValue("Green back")).toBeTruthy();
  });

  it("switches to an own drawn back and back to none", async () => {
    const { saved } = await openTemplate();
    fireEvent.change(select(), { target: { value: option("Свой рисунок")!.value } });
    await waitFor(async () => expect((await saved()).back).toBeTruthy());
    fireEvent.change(select(), { target: { value: "" } });
    await waitFor(async () => expect((await saved()).back).toBeUndefined());
  });

  it("creates a matching back, links it and opens it", async () => {
    const { saved } = await openTemplate();
    fireEvent.click(screen.getByRole("button", { name: "Создать подходящую" }));
    expect(await screen.findByDisplayValue(/^Рубашка «/)).toBeTruthy();
    await waitFor(async () => expect((await saved()).sharedBack).toBeTruthy());
  });

  it("warns about an unfit back chosen earlier", async () => {
    await openTemplate((p) => void (p.components[0]!.sharedBack = "wide"));
    expect(screen.getByText("Рубашка не подходит: другой размер")).toBeTruthy();
    expect(select().value).toBe("wide");
  });
});
