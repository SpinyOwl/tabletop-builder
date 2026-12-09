import { expect, test } from "@playwright/test";

test("a component opens in the editor and the back side can be added", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page.getByRole("link", { name: "Deck template" }).click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Рубашка" }).click();
  await expect(page.getByRole("button", { name: "Рубашка" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});
