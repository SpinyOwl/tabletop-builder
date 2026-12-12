import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const FONT = new URL("../src/library/demo/Philosopher-Bold.ttf", import.meta.url);
const LOGO = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>`,
);

test("pictures and fonts upload into the project and are ready to use", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });

  const pictures = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Добавить" }).first().click();
  await page.getByRole("menuitem", { name: "Загрузить картинки…" }).click();
  await (await pictures).setFiles({ name: "crest.svg", mimeType: "image/svg+xml", buffer: LOGO });
  await expect(tree.getByText("crest.svg", { exact: true })).toBeVisible();

  await tree.getByText("Шаблон «Заклинания»", { exact: true }).click();
  await page.getByRole("tree", { name: "Элементы" }).getByText("Название", { exact: true }).click();
  const font = page.getByLabel("Шрифт");
  const fonts = page.waitForEvent("filechooser");
  await font.selectOption({ label: "Загрузить шрифт…" });
  await (
    await fonts
  ).setFiles({
    name: "Display-Bold.ttf",
    mimeType: "font/ttf",
    buffer: await readFile(FONT),
  });
  // The family comes from the file's own name table, not from its file name.
  await expect(font).toHaveValue("Philosopher");
  // Same bytes as the demo's font: stored once, under its first name.
  await expect(tree.getByText(/\.ttf$/)).toHaveText(["Philosopher-Bold.ttf"]);
});
