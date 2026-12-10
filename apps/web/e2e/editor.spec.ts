import { expect, test, type Page } from "@playwright/test";

async function openTemplate(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Deck template/ })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
}

test("draw a rectangle, edit it in the inspector, undo and redo @webkit", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await openTemplate(page);
  const layers = page.getByRole("tree", { name: "Слои" });
  await expect(layers.getByRole("treeitem")).toHaveCount(5);

  await page.getByRole("button", { name: "Прямоугольник" }).click();
  const box = (await page.getByTestId("canvas").boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx - 40, cy - 30);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy + 30, { steps: 5 });
  await page.mouse.up();
  await expect(layers.getByRole("treeitem")).toHaveCount(6);
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Rectangle");

  await page.getByLabel("Название", { exact: true }).fill("Badge");
  await page.getByLabel("Название", { exact: true }).blur();
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Badge");

  await page.keyboard.press("Control+d");
  await expect(layers.getByRole("treeitem")).toHaveCount(7);
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Badge 2");

  await page.keyboard.press("Delete");
  await expect(layers.getByRole("treeitem")).toHaveCount(6);
  await page.getByRole("button", { name: /Отменить/ }).click();
  await expect(layers.getByRole("treeitem")).toHaveCount(7);
  await page.getByRole("button", { name: /Повторить/ }).click();
  await expect(layers.getByRole("treeitem")).toHaveCount(6);

  await expect(page.getByText("Сохранено")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tree", { name: "Слои" }).getByRole("treeitem")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("drag moves a layer with snapping", async ({ page }) => {
  await openTemplate(page);
  await page.getByRole("tree", { name: "Слои" }).getByRole("treeitem", { name: /Cost/ }).click();
  const x = page.getByLabel("X", { exact: true });
  const before = Number(await x.inputValue());
  const handle = page.locator("[data-node-id] ellipse").first();
  const b = (await handle.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 60, b.y + b.height / 2 + 40, { steps: 6 });
  await page.mouse.up();
  const after = Number(await x.inputValue());
  expect(after).toBeLessThan(before);
  expect((after * 2) % 1).toBe(0); // 0.5 mm snap
});

test("a component opens in the editor and the back side can be added @webkit", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Deck template/ })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Рубашка" }).click();
  await expect(page.getByRole("button", { name: "Рубашка" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});
