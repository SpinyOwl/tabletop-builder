import { expect, test } from "@playwright/test";

test("a project file opens as read-only text and Ctrl+U switches back to its editor", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("navigation", { name: "Виды" })
    .getByRole("button", { name: "Файлы" })
    .click();
  const files = page.getByRole("tree", { name: "Файлы" });
  await files.getByRole("treeitem", { name: "templates" }).click();
  const templateFile = files.getByRole("treeitem", { name: /\.json$/ }).first();
  const fileName = (await templateFile.textContent())!.trim();
  await templateFile.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Открыть как текст" }).click();
  await expect(page).toHaveURL(/\/src\/c\/c_[^/]+\.json$/);
  await expect(page.getByRole("tab", { name: new RegExp(`^${fileName}`) })).toBeVisible();

  const editor = page.getByTestId("monaco");
  await expect(editor.locator(".view-lines")).toContainText('"id": "c_');
  // JSON is highlighted: keys and values get their own colours.
  const tokenClasses = await editor
    .locator(".view-lines span[class^='mtk']")
    .evaluateAll((spans) => new Set(spans.map((s) => s.className)).size);
  expect(tokenClasses).toBeGreaterThan(2);
  // Typing changes nothing.
  await editor.locator(".view-lines").click();
  const before = await editor.locator(".view-lines").textContent();
  await page.keyboard.type("xyz");
  await expect(editor.locator(".view-lines")).toHaveText(before!);

  await page.keyboard.press("Control+U");
  await expect(page).toHaveURL(/\/c\/c_[^/]+$/);
  await page.keyboard.press("Control+U");
  await expect(page).toHaveURL(/\/src\/c\/c_[^/]+\.json$/);
});
