import { expect, test } from "@playwright/test";

test("after the first visit the app opens and works without network", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByText("Приложение готово к работе без интернета")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  await page
    .getByRole("tree", { name: "Проект" })
    .getByRole("treeitem", { name: "Шаблон «Заклинания»" })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  await context.setOffline(false);
});
