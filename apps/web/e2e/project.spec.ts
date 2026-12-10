import { expect, test } from "@playwright/test";

test("a renamed project survives a reload @webkit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  await page.getByLabel("Название").fill("Reloaded");
  await expect(page.getByText("Сохранено")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Название")).toHaveValue("Reloaded");
  await page
    .getByRole("navigation", { name: "Путь" })
    .getByRole("link", { name: "Проекты" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Проекты" })).toBeVisible();
  await expect(page.getByText("Reloaded")).toBeVisible();
});
