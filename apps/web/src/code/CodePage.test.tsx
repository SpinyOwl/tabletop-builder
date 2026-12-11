import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { addHtmlCard, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function open(path: (p: Project, markupId: string) => string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells");
  const { markup } = addHtmlCard(project, "Spell");
  project.stylesheets.push({ id: "s1", name: "base", css: "a{}", folder: undefined });
  const route = path(project, markup.id);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/${route}`, platform);
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved };
}

describe("code page", () => {
  it("edits a markup's HTML", async () => {
    const { saved } = await open((_, id) => `m/${id}`);
    const input = await screen.findByLabelText("Исходный код: Spell");
    fireEvent.change(input, { target: { value: "<b>{{Name}}</b>" } });
    await waitFor(async () => expect((await saved()).markups[0]!.html).toBe("<b>{{Name}}</b>"));
  });

  it("edits a stylesheet's CSS", async () => {
    const { saved } = await open(() => "s/s1");
    const input = await screen.findByLabelText("Исходный код: base");
    expect((input as HTMLTextAreaElement).value).toBe("a{}");
    fireEvent.change(input, { target: { value: "b{}" } });
    await waitFor(async () => expect((await saved()).stylesheets[0]!.css).toBe("b{}"));
  });

  it("previews the card the markup draws", async () => {
    await open((_, id) => `m/${id}`);
    const preview = await screen.findByRole("region", { name: "Предпросмотр" });
    expect(preview.textContent).toContain("Spell");
    expect(preview.querySelector("svg .guide-safe")).toBeTruthy();
  });

  it("hides the preview and stops wrapping lines from its tool bar, and remembers it", async () => {
    await open((_, id) => `m/${id}`);
    const bar = await screen.findByRole("toolbar", { name: "Код" });
    const input = await screen.findByLabelText("Исходный код: Spell");
    expect(input.className).not.toContain("nowrap");
    fireEvent.click(within(bar).getByRole("button", { name: "Перенос строк" }));
    expect(input.className).toContain("nowrap");
    fireEvent.click(within(bar).getByRole("button", { name: "Предпросмотр" }));
    expect(screen.queryByRole("region", { name: "Предпросмотр" })).toBeNull();
    expect(localStorage.getItem("ttb:view.code.preview")).toBe("closed");
  });

  it("offers no preview switch for a stylesheet", async () => {
    await open(() => "s/s1");
    const bar = await screen.findByRole("toolbar", { name: "Код" });
    expect(within(bar).queryByRole("button", { name: "Предпросмотр" })).toBeNull();
  });

  it("says when no card draws the markup", async () => {
    await open((p) => {
      p.markups.push({ id: "mk_free", name: "Free", html: "", folder: undefined });
      return "m/mk_free";
    });
    expect(await screen.findByText("Эту разметку пока не рисует ни один компонент.")).toBeTruthy();
  });

  it("says when the markup is gone", async () => {
    await open(() => "m/none");
    expect(await screen.findByText("Разметка не найдена.")).toBeTruthy();
  });
});
