import { expect, test } from "@playwright/test";

test("library loads without console errors and switches language", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Проекты");
  await page.getByRole("button", { name: "Язык" }).click();
  await page.getByRole("menuitemradio", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projects");
  expect(errors).toEqual([]);
});

test("unknown deep links fall back to the app", async ({ page }) => {
  await page.goto("/some/deep/link");
  await expect(page.getByRole("link", { name: /Tabletop Builder/ })).toBeVisible();
});

test("a created project survives a reload (IndexedDB)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "+ Новый проект" }).click();
  await page.getByLabel("Название").fill("E2E deck");
  await page.getByRole("button", { name: "Создать" }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  await page.getByLabel("Название").fill("E2E deck renamed");
  await expect(page.getByText("Сохранено")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Название")).toHaveValue("E2E deck renamed");
  await page.getByRole("link", { name: /К проектам/ }).click();
  await expect(page.getByText("E2E deck renamed")).toBeVisible();
});

test(".ttb export and import round-trip", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  const download = page.waitForEvent("download");
  // Headless Chromium has no save picker UI; force the download fallback.
  await page.evaluate(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.getByRole("button", { name: "Скачать .ttb" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Demo.ttb");
  const path = await file.path();

  await page.getByRole("link", { name: /К проектам/ }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Открыть файл .ttb" }).click();
  await (await chooser).setFiles(path);
  await expect(page.getByRole("link", { name: /Demo \(2\)/ })).toBeVisible();
});
