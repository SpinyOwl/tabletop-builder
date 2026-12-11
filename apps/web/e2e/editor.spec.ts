import { expect, test, type Page } from "@playwright/test";

async function openTemplate(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await expect(page).toHaveURL(/\/p\/p_/);
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Шаблон «Заклинания»/ })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
}

test("draw a rectangle, edit it in the inspector, undo and redo @webkit", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await openTemplate(page);
  const layers = page.getByRole("tree", { name: "Элементы" });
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
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Прямоугольник");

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
  await expect(page.getByRole("tree", { name: "Элементы" }).getByRole("treeitem")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("drag moves a layer with snapping", async ({ page }) => {
  await openTemplate(page);
  await page
    .getByRole("tree", { name: "Элементы" })
    .getByRole("treeitem", { name: /Цена/ })
    .click();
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

test("a layer picked in the panel drags even when covered by another layer", async ({ page }) => {
  await openTemplate(page);
  const layers = page.getByRole("tree", { name: "Элементы" });
  const cost = page.locator("[data-node-id] ellipse").first();
  const c = (await cost.boundingBox())!;
  const mid = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
  // Cover the Cost badge with a new rectangle drawn on top of it.
  await page.getByRole("button", { name: "Прямоугольник" }).click();
  await page.mouse.move(mid.x - 30, mid.y - 30);
  await page.mouse.down();
  await page.mouse.move(mid.x + 30, mid.y + 30, { steps: 4 });
  await page.mouse.up();
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Прямоугольник");

  // A plain click inside the selection still picks the layer drawn on top.
  await layers.getByRole("treeitem", { name: /Цена/ }).click();
  await page.mouse.click(mid.x, mid.y);
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Прямоугольник");

  await layers.getByRole("treeitem", { name: /Цена/ }).click();
  const x = page.getByLabel("X", { exact: true });
  const before = Number(await x.inputValue());
  await page.mouse.move(mid.x, mid.y);
  await page.mouse.down();
  await page.mouse.move(mid.x + 50, mid.y, { steps: 6 });
  await page.mouse.up();
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Цена");
  expect(Number(await x.inputValue())).toBeGreaterThan(before);

  // Ctrl-click goes one layer down the stack under the pointer.
  await page.mouse.click(mid.x - 20, mid.y - 20);
  await expect(layers.getByRole("treeitem", { selected: true })).toContainText("Прямоугольник");
  await page.keyboard.down("Control");
  await page.mouse.click(mid.x - 20, mid.y - 20);
  await page.keyboard.up("Control");
  await expect(layers.getByRole("treeitem", { selected: true })).not.toContainText("Прямоугольник");
});

test("a component opens in the editor and the back side can be added @webkit", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Герой/ })
    .click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Рубашка" }).click();
  await expect(page.getByRole("button", { name: "Рубашка" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});

test("a template's shared back is picked among fitting components and opens in the editor", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("region", { name: "Рабочая область" })
    .getByRole("link", { name: /^Шаблон «Заклинания»/ })
    .click();
  const picker = page.getByRole("combobox", { name: "Рубашка", exact: true });
  await expect(picker).toHaveValue(/.+/);
  await expect(
    picker.locator("option", { hasText: "Герой — есть подвижные части" }),
  ).toHaveAttribute("disabled", "");
  await expect(picker.locator("option", { hasText: "Ресурсы" })).toHaveCount(0);
  await page.getByRole("button", { name: "Рубашка «Рубашка» ↗" }).click();
  await expect(page.getByLabel("Название")).toHaveValue("Рубашка");
});

test("on a 1024 px window the properties slide over the canvas and stay inside it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("button", { name: "Проект", exact: true }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Шаблон «Заклинания»", { exact: true })
    .click();
  await expect(page.getByRole("tree", { name: "Проект" })).toBeHidden();
  await page.getByRole("button", { name: "Свойства", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Свойства" });
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(1024);
});
