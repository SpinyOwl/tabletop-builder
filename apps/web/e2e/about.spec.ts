import { expect, test } from "@playwright/test";

test("About shows the copyright and opens the license list", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Меню" }).click();
  await page.getByRole("menuitem", { name: "О программе" }).click();
  const dialog = page.getByRole("dialog", { name: "О программе" });
  await expect(dialog.getByText("© 2026 SpinyOwl")).toBeVisible();
  await expect(dialog.getByText(/принадлежат вам/)).toBeVisible();

  await dialog.getByRole("button", { name: "Лицензии" }).click();
  const licenses = page.getByRole("dialog", { name: "Лицензии" });
  await licenses.getByText("Tabletop Builder · FCL-1.0-MIT").click();
  await expect(licenses.getByText("Fair Core License, Version 1.0").first()).toBeVisible();

  await licenses.getByRole("searchbox", { name: "Найти пакет или лицензию" }).fill("react-dom");
  const reactDom = licenses.locator("details", { hasText: /^react-dom \S+ · MIT/ });
  await reactDom.locator("summary").click();
  await expect(reactDom.getByText(/Permission is hereby granted/)).toBeVisible();
});
