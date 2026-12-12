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

test("the tree add menu fits its entries on one line each", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("button", { name: "Добавить" }).first().click();
  const items = page.getByRole("menu").getByRole("menuitem");
  // Text taller than its row spills over the neighbouring entries.
  const spills = await items.evaluateAll((els) =>
    els.filter((e) => {
      const text = document.createRange();
      text.selectNodeContents(e);
      return text.getBoundingClientRect().height > e.getBoundingClientRect().height;
    }),
  );
  expect(await items.count()).toBeGreaterThan(5);
  expect(spills).toHaveLength(0);
});

test("a new deck draws an existing template from a new empty table", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const add = async (name: string) => {
    await page.getByRole("button", { name: "Добавить" }).first().click();
    await page.getByRole("menu").getByRole("menuitem", { name }).click();
  };
  await add("Пустая таблица");
  await expect(page).toHaveURL(/\/t\/t_/);
  await expect(page.getByRole("columnheader", { name: /Название/ })).toBeVisible();
  await add("Колода…");
  const dialog = page.getByRole("dialog", { name: "Новая колода" });
  await dialog.getByLabel("Название").fill("Пустая колода");
  await dialog.getByLabel("Шаблон").selectOption({ label: "Шаблон «Заклинания»" });
  await dialog.getByLabel("Таблица").selectOption({ label: "Таблица" });
  await dialog.getByRole("button", { name: "Создать" }).click();
  await expect(page).toHaveURL(/\/d\/d_/);
  await expect(page.getByText(/В колоде нет карт: выберите шаблон/)).toBeVisible();
});
