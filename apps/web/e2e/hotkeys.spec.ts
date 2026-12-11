import { expect, test } from "@playwright/test";

test("a rebound palette key works at once and after a reload", async ({ page }) => {
  await page.goto("/");
  // The key listener exists once the library has rendered; pressing earlier is lost.
  await expect(page.getByRole("heading", { level: 1, name: "Проекты" })).toBeVisible();
  await page.keyboard.press("Control+/");
  await expect(page.getByRole("heading", { name: "Горячие клавиши" })).toBeVisible();
  const row = page.locator("li", { hasText: "Найти ресурс или команду" });
  await row.getByRole("button", { name: /^Изменить Ctrl\+K/ }).click();
  await page.keyboard.press("Control+J");
  await expect(row.getByText("изменено")).toBeVisible();

  await page.reload();
  await expect(row.getByRole("button", { name: /^Изменить Ctrl\+J/ })).toBeVisible();
  await page.getByRole("button", { name: "Назад" }).click();
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page.getByRole("tree", { name: "Проект" })).toBeVisible();
  await page.keyboard.press("Control+K");
  await expect(page.getByRole("dialog", { name: /Найти ресурс или команду/ })).toBeHidden();
  await page.keyboard.press("Control+J");
  await expect(page.getByRole("dialog", { name: /Найти ресурс или команду/ })).toBeVisible();
});
