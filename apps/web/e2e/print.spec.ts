import { expect, test } from "@playwright/test";

test("a print profile opens from the tree and previews the sheets", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  await expect(page).toHaveURL(/\/p\/pp_/);
  await expect(page.getByText(/\d+ стр\., \d+ карт/)).toBeVisible();
  await expect(page.locator(".sheet-paper svg").first()).toBeVisible();
});
