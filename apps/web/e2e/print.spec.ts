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
  await expect(page.getByText(/\d+ стр\., \d+ детал/)).toBeVisible();
  await expect(page.locator(".sheet-paper svg").first()).toBeVisible();
});

test("the print tab downloads a PDF with one page per previewed page @webkit", async ({ page }) => {
  await openPrintTab(page);
  await page.getByLabel("Печатать рубашки на обороте").check();
  const count = await page.getByText(/\d+ стр\., \d+ детал/).textContent();
  const pages = Number(/(\d+) стр\./.exec(count ?? "")?.[1]);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать", exact: true }).click();
  const file = await (await download).path();
  const pdf = await readFile(file, "latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(pages);
  await expect(page.getByRole("status")).toBeVisible();
});

test("the duplex calibration sheet downloads as a two-page PDF", async ({ page }) => {
  await openPrintTab(page);
  await page.getByLabel("Печатать рубашки на обороте").check();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать лист калибровки" }).click();
  const pdf = await readFile(await (await download).path(), "latin1");
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(2);
});

test("a printed page opens large and zooms", async ({ page }) => {
  await openPrintTab(page);
  await page
    .getByRole("button", { name: /^Открыть крупно/ })
    .first()
    .click();
  const viewer = page.getByRole("dialog");
  await expect(viewer.locator(".viewer-paper svg")).toBeVisible();
  const before = (await viewer.locator(".viewer-paper").boundingBox())!.width;
  await viewer.getByRole("button", { name: "Крупнее" }).click();
  await viewer.getByRole("button", { name: "Крупнее" }).click();
  const after = (await viewer.locator(".viewer-paper").boundingBox())!.width;
  expect(after).toBeGreaterThan(before * 1.5);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
});

test("a dial project prints cut pages, an assembly sheet and cut files in a ZIP", async ({
  page,
}) => {
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Герой с диском/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Создать" }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  // Three hero bases on one sheet, their dials on another.
  await expect(page.getByText("2 стр., 6 деталей")).toBeVisible();
  await page.getByLabel("Файлы реза для плоттера (.svg, .dxf)").check();
  await page.getByLabel("Страница реза после каждого листа").check();
  await expect(page.locator(".sheet-paper g#cut").first()).toBeAttached();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать", exact: true }).click();
  const file = await download;
  // Headless Chromium names a download "download" when its name isn't ASCII («Герои.zip»).
  const zip = await readFile(await file.path(), "latin1");
  expect(zip.startsWith("PK")).toBe(true);
  for (const name of ["-01.cut.svg", "-01.cut.dxf", "-02.cut.svg", "-02.cut.dxf", ".pdf"])
    expect(zip).toContain(name);
  // The ZIP stores files uncompressed: 2 sheets, a cut page after each, 1 assembly page.
  expect(zip.match(/\/Type \/Page\b/g)).toHaveLength(5);
});

test("a board larger than the paper prints as tiles after its assembly page", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/");
  await page.locator("button", { hasText: "500 × 500" }).click();
  await page.getByRole("button", { name: "Создать", exact: true }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  await expect(page.getByText(/^7 стр\., 1 поле на \d+ листах$/)).toBeVisible();
  await expect(page.locator(".sheet-grid .sheet")).toHaveCount(7);
  await expect(page.getByText("Стр. 1 · схема сборки")).toBeVisible();
  await expect(page.getByText("Стр. 2 · лист A1")).toBeVisible();
  await page.getByLabel("Если не помещается").selectOption("fullPage");
  await expect(page.getByText("1 стр., 1 деталь")).toBeVisible();
  await expect(page.locator(".sheet-grid .sheet")).toHaveCount(1);
});
