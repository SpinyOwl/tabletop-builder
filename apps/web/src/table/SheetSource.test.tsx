import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

const LINK = "https://docs.google.com/spreadsheets/d/e/2PACX-x/pubhtml";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
});

function serve(body: string, type = "text/csv") {
  const fetch = vi.fn(async () => new Response(body, { headers: { "content-type": type } }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function openTable() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/t/${project.tables[0]!.id}`, platform);
  const saved = async () => ((await platform.projects.load(project.id)) as Project).tables[0]!;
  return { project, saved };
}

async function link(url: string) {
  fireEvent.click(await screen.findByRole("button", { name: "Данные" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Связать с Google Sheet…" }));
  fireEvent.change(screen.getByLabelText("Ссылка на лист"), { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "Связать" }));
}

describe("Google Sheet source", () => {
  it("follows the sheet, keeps row ids by position and is read-only", async () => {
    const { project, saved } = await openTable();
    const ids = project.tables[0]!.rows.map((r) => r.id);
    const fetch = serve("Name,Cost\nBolt,1\nNova,2");
    await link(LINK);
    await waitFor(async () => expect((await saved()).source.kind).toBe("gsheet"));
    expect(fetch).toHaveBeenCalledWith(
      "https://docs.google.com/spreadsheets/d/e/2PACX-x/pub?output=csv",
    );
    expect((await saved()).rows.map((r) => r.id)).toEqual(ids.slice(0, 2));
    expect(screen.queryByRole("button", { name: "Строка" })).toBeNull();
    expect(screen.getByText(/Google Sheet · обновлено/)).toBeTruthy();

    serve("Name,Cost\nBolt,5");
    fireEvent.click(screen.getByRole("button", { name: "Данные" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Обновить из Google Sheet" }));
    await waitFor(async () => expect((await saved()).rows).toHaveLength(1));
  });

  it("explains a sheet that isn't published", async () => {
    await openTable();
    serve("<html>sign in</html>", "text/html");
    await link(LINK);
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      expect.stringMatching(/не опубликован/),
    );
  });
});
