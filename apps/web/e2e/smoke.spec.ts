import { expect, test } from "@playwright/test";

test("app shell loads without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Проекты");
  await page.getByRole("button", { name: "EN" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projects");
  expect(errors).toEqual([]);
});

test("deep links fall back to the app", async ({ page }) => {
  await page.goto("/p/some-project");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
