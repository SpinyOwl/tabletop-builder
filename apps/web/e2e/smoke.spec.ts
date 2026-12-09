import { expect, test } from "@playwright/test";

test("app loads without console errors and switches language", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tabletop Builder");
  await expect(page.getByText(/Редактор ассетов/)).toBeVisible();
  await page.getByRole("button", { name: "Язык" }).click();
  await page.getByRole("menuitemradio", { name: "English" }).click();
  await expect(page.getByText(/An asset editor/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("unknown deep links fall back to the app", async ({ page }) => {
  await page.goto("/some/deep/link");
  await expect(page.getByRole("heading", { name: "Страница не найдена" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Tabletop Builder/ }).first()).toBeVisible();
});
