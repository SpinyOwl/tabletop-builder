import { expect, test } from "@playwright/test";

test.use({ colorScheme: "dark" });

test("an open dropdown list wears the dark theme", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const sidebar = page.getByRole("complementary", { name: "Проект" });
  await sidebar.getByText("Задание", { exact: true }).click();

  const select = page.getByRole("combobox", { name: "Колода для просмотра" });
  await select.click();
  // A native list is drawn by the OS outside the page; the themed one is in the page.
  const other = page.getByRole("option", { name: "Задания" });
  await expect(other).toBeVisible();

  const colors = await other.evaluate((el) => {
    const token = (name: string, prop: "color" | "backgroundColor") => {
      const probe = document.createElement("span");
      probe.style[prop] = `var(${name})`;
      document.body.append(probe);
      const value = getComputedStyle(probe)[prop];
      probe.remove();
      return value;
    };
    const checked = el.parentElement!.querySelector("option:checked")!;
    return {
      text: getComputedStyle(el).color,
      fg: token("--fg", "color"),
      checked: getComputedStyle(checked).backgroundColor,
      selected: token("--bg-selected", "backgroundColor"),
    };
  });
  expect(colors.text).toBe(colors.fg);
  expect(colors.checked).toBe(colors.selected);
});
