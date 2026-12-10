import { expect, test } from "@playwright/test";

test("a deck opens from the project tree and shows its cards", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Deck", { exact: true }).first().click();
  await expect(page).toHaveURL(/\/d\/d_/);
  await expect(page.getByText(/\d+ карт из \d+ строк/)).toBeVisible();
  await expect(page.locator(".deck-face svg").first()).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Шаблон/ })).toBeVisible();
});
