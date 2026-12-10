import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

async function openProfile() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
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

  it("exports one chosen language", async () => {
    const { saved } = await openProfile();
    fireEvent.change(await screen.findByLabelText("Языки"), { target: { value: "en" } });
    await waitFor(async () => expect((await saved()).locales).toEqual(["en"]));
  });
});
