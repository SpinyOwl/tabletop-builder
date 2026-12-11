import { expect, test } from "@playwright/test";

test("the Shape mode drags a point of the shield and the size follows; undo restores it", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("treeitem", { name: /^Щит/ }).dblclick();
  await expect(page.getByTestId("canvas")).toBeVisible();

  await page.getByRole("button", { name: "Форма", exact: true }).click();
  await expect(page.getByTestId("shape-canvas")).toBeVisible();
  const points = page.getByRole("tree", { name: "Элементы формы" });
  await expect(points.getByRole("treeitem")).toHaveCount(7);
  const width = page.getByRole("spinbutton", { name: "Ширина" });
  await expect(width).toHaveValue("22");

  const point = (await page.locator('[data-point="0:1"]').boundingBox())!;
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await page.mouse.down();
  await page.mouse.move(point.x + 60, point.y, { steps: 5 });
  await page.mouse.up();
  await expect(points.getByRole("treeitem", { selected: true })).toContainText("Точка 2");
  expect(Number(await width.inputValue())).toBeGreaterThan(22);

  await page.keyboard.press("Control+z");
  await expect(width).toHaveValue("22");

  await page.getByRole("button", { name: "Лицо", exact: true }).click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Shape mode draws a rectangle, a pen contour and deletes points", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("treeitem", { name: /^Щит/ }).dblclick();
  await page.getByRole("button", { name: "Форма", exact: true }).click();
  const canvas = page.getByTestId("shape-canvas");
  const contours = page.getByRole("tree", { name: "Элементы формы" }).getByRole("treeitem", {
    name: /^Контур/,
  });
  await expect(contours).toHaveCount(1);
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  await page.keyboard.press("r");
  await expect(canvas).toHaveAttribute("data-tool", "rect");
  await page.mouse.move(cx - 40, cy - 40);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy + 40, { steps: 4 });
  await page.mouse.up();
  await expect(contours).toHaveCount(2);
  await expect(canvas).toHaveAttribute("data-tool", "points");

  await page.keyboard.press("p");
  for (const [dx, dy] of [
    [-30, -20],
    [30, -20],
    [0, 30],
  ])
    await page.mouse.click(cx + dx!, cy + dy!);
  await page.keyboard.press("Escape");
  await expect(contours).toHaveCount(3);
  await expect(contours.nth(2)).toContainText("3 точ.");

  await page.keyboard.press("v");
  await page.keyboard.press("Delete");
  await expect(contours.nth(2)).toContainText("2 точ.");
  await page.keyboard.press("Control+z");
  await expect(contours.nth(2)).toContainText("3 точ.");
});

test("the Shape mode unites contours and mirrors the outline", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("treeitem", { name: /^Щит/ }).dblclick();
  await page.getByRole("button", { name: "Форма", exact: true }).click();
  const canvas = page.getByTestId("shape-canvas");
  const contours = page.getByRole("tree", { name: "Элементы формы" }).getByRole("treeitem", {
    name: /^Контур/,
  });
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.keyboard.press("r");
  await page.mouse.move(cx - 60, cy - 200);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy, { steps: 4 });
  await page.mouse.up();
  await expect(contours).toHaveCount(2);

  const unite = page.getByRole("button", { name: "Объединить" });
  await expect(unite).toBeDisabled();
  await page.keyboard.press("Control+a");
  await unite.click();
  await expect(contours).toHaveCount(1);

  await page.getByLabel("Зеркало").selectOption({ label: "Слева направо" });
  await expect(canvas.locator(".shape-axis line")).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect(canvas.locator(".shape-axis line")).toHaveCount(0);
});

test("a figure on the face becomes the template's shape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("treeitem", { name: /^Щит/ }).dblclick();
  await page
    .getByRole("tree", { name: "Элементы" })
    .getByRole("treeitem", { name: "Кольцо" })
    .click();
  await page.getByRole("button", { name: "Сделать формой шаблона" }).click();
  await expect(page.getByTestId("shape-canvas")).toBeVisible();
  // The ring lies 2 mm inside the 22 mm shield.
  await expect(page.getByRole("spinbutton", { name: "Ширина" })).toHaveValue("18");
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("spinbutton", { name: "Ширина" })).toHaveValue("22");
});

test("the Shape mode warns about a contour that crosses itself", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("treeitem", { name: /^Щит/ }).dblclick();
  await page.getByRole("button", { name: "Форма", exact: true }).click();
  await expect(page.getByText("Контур в порядке: его можно вырезать.")).toBeVisible();
  const box = (await page.getByTestId("shape-canvas").boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.keyboard.press("p");
  for (const [dx, dy] of [
    [-60, -40],
    [60, 40],
    [60, -40],
    [-60, 40],
  ])
    await page.mouse.click(cx + dx!, cy + dy!);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("list", { name: "Проверка" })).toContainText(
    "контур 2 пересекает сам себя",
  );
});
