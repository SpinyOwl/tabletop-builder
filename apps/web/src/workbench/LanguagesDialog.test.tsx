import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

describe("project languages dialog", () => {
  it("adds a language, makes it the default and removes another", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    const saved = async () => (await platform.projects.load(project.id)) as Project;

    fireEvent.click(await screen.findByRole("button", { name: "Действия с проектом" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Языки…" }));
    const dialog = within(screen.getByRole("dialog"));
    const code = dialog.getByRole("textbox", { name: "Код языка" });
    fireEvent.change(code, { target: { value: "xx-?" } });
    fireEvent.click(dialog.getByRole("button", { name: "Добавить" }));
    expect(dialog.getByRole("alert")).toBeTruthy();
    fireEvent.change(code, { target: { value: "RU" } });
    fireEvent.click(dialog.getByRole("button", { name: "Добавить" }));
    await waitFor(async () => expect((await saved()).locales).toEqual(["en", "ru"]));

    fireEvent.click(dialog.getAllByRole("radio")[1]!);
    await waitFor(async () => expect((await saved()).defaultLocale).toBe("ru"));
    const removeButtons = dialog.getAllByRole("button", { name: /^Убрать язык/ });
    expect(removeButtons[1]).toHaveProperty("disabled", true);
    fireEvent.click(removeButtons[0]!);
    await waitFor(async () => expect((await saved()).locales).toEqual(["ru"]));
  });
});
