import { expect, test, type Page } from "@playwright/test";

// A first visit: no remembered tour, so the welcome shows.
test.use({ storageState: { cookies: [], origins: [] } });

/** Walks the tour to its end: → on every step, F5 on the step that asks to try Play. */
async function walkTour(page: Page) {
  const count = page.locator(".tour-count");
  for (let step = 1; step <= 14; step++) {
    await expect(count).toHaveText(new RegExp(`^Шаг ${step} из 14$`));
    await page.keyboard.press(step === 10 ? "F5" : "ArrowRight");
  }
}

for (const width of [1440, 1024]) {
  test(`the tour walks every step at ${width} px and offers to keep the demo`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/");
    await page.getByRole("button", { name: "Начать тур" }).click();
    await walkTour(page);
    const done = page.getByRole("dialog", { name: "Тур пройден" });
    await done.getByRole("button", { name: "Оставить демо" }).click();
    await expect(done).toBeHidden();
  });
}

test("a skipped welcome stays away and the tour resumes from Help", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Проекты" })).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Меню" }).click();
  await page.getByRole("menuitem", { name: "Обучающий тур" }).click();
  await expect(page.locator(".tour-count")).toHaveText("Шаг 1 из 14");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".tour-count")).toHaveText("Шаг 3 из 14");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByRole("button", { name: "Меню" }).click();
  await page.getByRole("menuitem", { name: "Продолжить тур (шаг 3)" }).click();
  await expect(page.getByRole("heading", { name: "Редактор компонента" })).toBeVisible();
  await expect(page).toHaveURL(/\/c\/c_/);
});

test("the ? in the view bar tours the open screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить" }).click();
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Обзор этого экрана" }).click();
  for (const title of ["Панель колоды", "Карты", "Карты колоды", "Настройки колоды"]) {
    await expect(page.locator(".tour-popover h2")).toHaveText(title);
    await page.keyboard.press("ArrowRight");
  }
  await expect(page.locator(".tour-popover")).toBeHidden();

  // Every kind of tab has its tour, HTML included.
  await page.getByRole("tree", { name: "Проект" }).getByText("Разметка HTML").click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Задание", { exact: true })
    .last()
    .click();
  await expect(page).toHaveURL(/\/m\/mk_/);
  await page.getByRole("button", { name: "Обзор этого экрана" }).click();
  for (const title of ["Панель кода", "Код", "Элементы", "Свойства"]) {
    await expect(page.locator(".tour-popover h2")).toHaveText(title);
    await page.keyboard.press("ArrowRight");
  }
  await expect(page.locator(".tour-popover")).toBeHidden();
});
