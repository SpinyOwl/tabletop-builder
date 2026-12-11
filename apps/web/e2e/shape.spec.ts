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
