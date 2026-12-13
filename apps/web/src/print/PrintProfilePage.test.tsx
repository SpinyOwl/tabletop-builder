import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, plyStack, updatePly, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

async function openProfile(preset: "deck" | "dial" = "deck", edit?: (p: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", preset);
  edit?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/p/${project.printProfiles[0]!.id}`, platform);
  const saved = async () =>
    ((await platform.projects.load(project.id)) as Project).printProfiles[0]!;
  return { saved };
}

describe("print profile page", () => {
  it("switches the paper to a named size", async () => {
    const { saved } = await openProfile();
    fireEvent.change(await screen.findByLabelText("Формат"), { target: { value: "letter" } });
    await waitFor(async () =>
      expect((await saved()).paper).toEqual({ width: 215.9, height: 279.4 }),
    );
  });

  it("shows the flip and offsets only for double-sided printing", async () => {
    const { saved } = await openProfile();
    expect(screen.queryByLabelText("Переворот листа")).toBeNull();
    fireEvent.click(await screen.findByLabelText("Печатать рубашки на обороте"));
    fireEvent.change(await screen.findByLabelText("Переворот листа"), {
      target: { value: "short" },
    });
    await waitFor(async () =>
      expect((await saved()).duplex).toMatchObject({ enabled: true, flip: "short" }),
    );
  });

  it("prints large boards on one page of their size for print shops", async () => {
    const { saved } = await openProfile();
    expect(await screen.findByLabelText("Полоса клея")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Если не помещается"), {
      target: { value: "fullPage" },
    });
    await waitFor(async () => expect((await saved()).tiling.fullPage).toBe(true));
    expect(screen.queryByLabelText("Полоса клея")).toBeNull();
    fireEvent.change(screen.getByLabelText("Если не помещается"), { target: { value: "butt" } });
    await waitFor(async () =>
      expect((await saved()).tiling).toMatchObject({ fullPage: false, join: "butt" }),
    );
  });

  it("switches tokens from tight packing to the card grid", async () => {
    const { saved } = await openProfile();
    const packing = await screen.findByLabelText("Укладка");
    expect((packing as HTMLSelectElement).value).toBe("tight");
    fireEvent.change(packing, { target: { value: "grid" } });
    await waitFor(async () => expect((await saved()).packing).toBe("grid"));
  });

  it("exports one chosen language", async () => {
    const { saved } = await openProfile();
    fireEvent.change(await screen.findByLabelText("Языки"), { target: { value: "en" } });
    await waitFor(async () => expect((await saved()).locales).toEqual(["en"]));
  });
});

describe("print profile preview", () => {
  it("lays out the first deck's cards on sheets", async () => {
    await openProfile();
    expect(await screen.findByText("1 стр., 6 деталей")).toBeTruthy();
    expect(screen.getByText("Стр. 1 · лицо")).toBeTruthy();
  });

  it("picks what to print from the list beside the sheets", async () => {
    await openProfile();
    const targets = await screen.findByRole("navigation", { name: "Что печатать" });
    const project = within(targets).getByRole("button", { name: "Весь проект" });
    expect(project.getAttribute("aria-current")).toBeNull();
    fireEvent.click(within(targets).getByRole("button", { name: "Deck template" }));
    expect(await screen.findByText("1 стр., 1 деталь")).toBeTruthy();
    expect(
      within(targets).getByRole("button", { name: "Deck template" }).getAttribute("aria-current"),
    ).toBe("true");
  });

  it("adds a back page after each front with double-sided printing", async () => {
    await openProfile();
    fireEvent.click(await screen.findByLabelText("Печатать рубашки на обороте"));
    expect(await screen.findByText("Стр. 2 · оборот")).toBeTruthy();
  });
});

describe("cutting", () => {
  it("saves the cut files and cut page switches", async () => {
    const { saved } = await openProfile();
    fireEvent.click(await screen.findByLabelText("Файлы реза для плоттера (.svg, .dxf)"));
    fireEvent.click(screen.getByLabelText("Страница реза после каждого листа"));
    await waitFor(async () => expect((await saved()).cut).toEqual({ files: true, pdfPage: true }));
  });

  it("previews layered cards as layer pieces and parts, with cut lines when cutting is on", async () => {
    await openProfile("dial");
    // Each hero as its backing and its base layer, then the three dials on a sheet of their own.
    expect(await screen.findByText("2 стр., 9 деталей")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Открыть крупно: Стр. 1 · лицо" }));
    const viewer = await screen.findByRole("dialog");
    expect(viewer.querySelector("g#cut")).toBeNull();
    fireEvent.click(screen.getByLabelText("Страница реза после каждого листа"));
    // Six outlines, six pivot holes and the three windows of the base layers.
    await waitFor(() => expect(viewer.querySelectorAll("g#cut path").length).toBe(15));
  });
});

describe("layers on several materials", () => {
  const boardBacking = (project: Project) => {
    const hero = project.templates.find((t) => t.plies.length)!;
    const backing = plyStack(hero)[0]!.ply.id;
    updatePly(hero, backing, { material: "board" });
  };

  it("previews one material at a time and gives each its own paper", async () => {
    const { saved } = await openProfile("dial", boardBacking);
    const shown = await screen.findByRole("group", { name: "Материал" });
    expect(within(shown).getByRole("button", { name: "картон" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    // Three board backings on one sheet.
    expect(await screen.findByText("1 стр., 3 детали")).toBeTruthy();
    fireEvent.click(within(shown).getByRole("button", { name: "бумага" }));
    expect(await screen.findByText("2 стр., 6 деталей")).toBeTruthy();
    const board = screen.getByRole("group", { name: "картон" });
    fireEvent.change(within(board).getByLabelText("Формат"), { target: { value: "a3" } });
    await waitFor(async () =>
      expect((await saved()).materials.board).toMatchObject({
        print: true,
        paper: { width: 297, height: 420 },
      }),
    );
  });

  it("leaves a material the profile does not print out of the preview", async () => {
    await openProfile("dial", (project) => {
      boardBacking(project);
      project.printProfiles[0]!.materials.board = { print: false };
    });
    expect(await screen.findByText("2 стр., 6 деталей")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Материал" })).toBeNull();
  });
});

describe("duplex calibration", () => {
  it("adds the ruler readings to the back offset", async () => {
    const { saved } = await openProfile();
    fireEvent.click(await screen.findByLabelText("Печатать рубашки на обороте"));
    fireEvent.change(await screen.findByLabelText("Показание X"), { target: { value: "1.5" } });
    fireEvent.change(screen.getByLabelText("Показание Y"), { target: { value: "-0.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Добавить к сдвигу" }));
    await waitFor(async () =>
      expect((await saved()).duplex).toMatchObject({ offsetX: 1.5, offsetY: -0.5 }),
    );
  });
});

describe("large page viewer", () => {
  it("opens a page large, zooms, pages through and closes", async () => {
    await openProfile();
    fireEvent.click(await screen.findByLabelText("Печатать рубашки на обороте"));
    fireEvent.click(await screen.findByRole("button", { name: "Открыть крупно: Стр. 1 · лицо" }));
    expect(screen.getByText("Стр. 1 · лицо из 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Крупнее" }));
    expect(screen.getByText("125%")).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Стр. 2 · оборот из 2")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Следующая страница" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
