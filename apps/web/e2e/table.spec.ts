import { expect, test } from "@playwright/test";

test("a table opens from the project tree in its own tab", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByRole("treeitem", { name: /^Таблицы/ }).click();
  // The demo's table shares its name with the deck; tables come after decks.
  await tree.getByRole("treeitem", { name: "Заклинания", exact: true }).last().click();
  await expect(page).toHaveURL(/\/t\/t_/);
  const grid = page.getByRole("grid");
  await expect(grid.getByRole("columnheader").first()).toHaveText("#");
  await expect(grid.getByRole("row").nth(1)).toBeVisible();
  await expect(page.getByText(/строк: \d+/)).toBeVisible();
});
