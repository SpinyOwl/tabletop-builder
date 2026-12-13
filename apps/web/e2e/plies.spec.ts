import { expect, test, type Page } from "@playwright/test";

async function openSpells(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Шаблон «Заклинания»/ })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
}

async function drawRect(page: Page) {
  await page.getByRole("button", { name: "Прямоугольник" }).click();
  const box = (await page.getByTestId("canvas").boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx - 30, cy - 20);
  await page.mouse.down();
  await page.mouse.move(cx + 30, cy + 20, { steps: 4 });
  await page.mouse.up();
}

test("a second layer takes new elements, fades the others and can be deleted", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await openSpells(page);
  const plies = page.getByRole("list", { name: "Слои" });
  const elements = page.getByRole("tree", { name: "Элементы" });
  await expect(plies.getByRole("listitem")).toHaveCount(1);
  await expect(elements.getByRole("treeitem")).toHaveCount(5);

  await page.getByRole("button", { name: "Добавить слой над активным" }).click();
  await expect(plies.getByRole("listitem")).toHaveCount(2);
  await expect(elements.getByRole("treeitem")).toHaveCount(0);

  await drawRect(page);
  await expect(elements.getByRole("treeitem")).toHaveCount(1);
  await expect(page.locator('[data-testid="canvas"] g[opacity="0.35"]')).toHaveCount(1);

  await plies.getByText("Основа").click();
  await expect(elements.getByRole("treeitem")).toHaveCount(5);

  await plies.getByText("Слой").click();
  await page.getByRole("button", { name: /Удалить слой/ }).click();
  await expect(plies.getByRole("listitem")).toHaveCount(1);
  await expect(elements.getByRole("treeitem")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("a hole cuts its layer and shows as a dashed frame", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await openSpells(page);
  await page.getByRole("button", { name: "Вырез", exact: true }).click();
  await expect(page.locator('[data-testid="canvas"] [data-hole="true"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="canvas"] g[mask^="url(#"]').first()).toBeAttached();
  await expect(page.getByText("Прорезает насквозь свой слой")).toBeVisible();
});

test("the layers open in 3D and pull apart", async ({ page }) => {
  await openSpells(page);
  await page.getByRole("button", { name: "Добавить слой над активным" }).click();
  await page.getByRole("button", { name: "Посмотреть слои в 3D" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".ply3d-sheet")).toHaveCount(2);
  await dialog.getByLabel("Разнос").fill("80");
  await expect(dialog.locator(".ply3d-sheet").nth(1)).toHaveAttribute(
    "style",
    /translateZ\(83\.6px\)/,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
