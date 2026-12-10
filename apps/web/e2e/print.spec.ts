import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function openPrintTab(page: Page) {
  // The save picker would wait for a person; without it the app falls back to a download.
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  await expect(page).toHaveURL(/\/p\/pp_/);
}

test("a print profile opens from the tree and previews the sheets", async ({ page }) => {
  await openPrintTab(page);
  await expect(page.getByText(/\d+ стр\., \d+ карт/)).toBeVisible();
  await expect(page.locator(".sheet-paper svg").first()).toBeVisible();
});

test("the print tab downloads a PDF with one page per previewed page", async ({ page }) => {
  await openPrintTab(page);
  await page.getByLabel("Печатать рубашки на обороте").check();
  const count = await page.getByText(/\d+ стр\., \d+ карт/).textContent();
  const pages = Number(/(\d+) стр\./.exec(count ?? "")?.[1]);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать" }).click();
  const file = await (await download).path();
  const pdf = await readFile(file, "latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(pages);
  await expect(page.getByRole("status")).toBeVisible();
});
