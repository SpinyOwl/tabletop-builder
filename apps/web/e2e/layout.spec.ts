import { expect, test, type Page } from "@playwright/test";

/** How far the box's content runs past its own width, in px. */
async function sidewaysOverflow(page: Page, selector: string): Promise<number> {
  return page.locator(selector).evaluate((el) => el.scrollWidth - el.clientWidth);
}

/** Source lines Monaco draws beyond its visible width, in px past the edge summed up. */
async function linesPastEditorEdge(page: Page): Promise<number> {
  return page.locator(".monaco-editor .editor-scrollable").evaluate((box) => {
    const edge = box.getBoundingClientRect().right;
    const lines = [...box.querySelectorAll(".view-line > span")];
    return lines.reduce(
      (sum, line) => sum + Math.max(0, line.getBoundingClientRect().right - edge),
      0,
    );
  });
}

async function treeHeadTop(page: Page): Promise<number> {
  const box = await page
    .getByRole("complementary", { name: "Проект" })
    .getByRole("heading", { name: "Демо" })
    .boundingBox();
  return box!.y;
}

test.use({ viewport: { width: 1400, height: 860 } });

test("the markup tab fits its panes and the tree stays put between tabs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  const quest = tree.getByRole("treeitem", { name: "Задание", exact: true });
  await quest.first().click();
  await expect(page).toHaveURL(/\/c\/c_/);
  const canvasTop = await treeHeadTop(page);

  await tree.getByRole("treeitem", { name: /Разметка HTML/ }).click();
  await quest.last().click();
  await expect(page).toHaveURL(/\/m\/mk_/);
  const preview = page.getByRole("region", { name: "Предпросмотр" });
  await preview.getByRole("combobox", { name: "Колода для просмотра" }).selectOption({ index: 1 });
  await expect(preview.getByRole("button", { name: "Только эта карта" })).toBeInViewport({
    ratio: 1,
  });

  expect(await sidewaysOverflow(page, ".markup-preview")).toBeLessThanOrEqual(0);
  expect(await sidewaysOverflow(page, "html")).toBeLessThanOrEqual(0);
  // Long source lines wrap: no rendered line runs past the editor's right edge.
  expect(await linesPastEditorEdge(page)).toBe(0);
  expect(await treeHeadTop(page)).toBe(canvasTop);
});

/** Where the frame's panels sit: they must not move when another tab opens. */
async function frameBoxes(page: Page) {
  const box = async (name: string, role: "region" | "complementary") =>
    page.getByRole(role, { name, exact: true }).boundingBox();
  return {
    structure: await box("Структура", "region"),
    properties: await box("Свойства", "complementary"),
    toggle: await page.getByRole("button", { name: "Свойства", exact: true }).boundingBox(),
    treeHead: await treeHeadTop(page),
  };
}

test("the frame's panels stay in place on every kind of tab", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  const item = (name: string) => tree.getByRole("treeitem", { name, exact: true });
  await item("Задание").first().click();
  await expect(page).toHaveURL(/\/c\/c_/);
  const frame = await frameBoxes(page);

  const open = (name: string, which: "first" | "last" = "last") => item(name)[which]().click();
  // The demo's table and deck share a name; Data comes before Build.
  const tabs: [() => Promise<void>, RegExp][] = [
    [() => open("Заклинания"), /\/d\/d_/],
    [() => open("Заклинания", "first"), /\/t\/t_/],
    [() => open("Разметка HTML 1").then(() => open("Задание")), /\/m\/mk_/],
    [() => open("Стили CSS 1").then(() => open("quest")), /\/s\/css_/],
    [() => open("A4"), /\/p\/pp_/],
  ];
  for (const [go, url] of tabs) {
    await go();
    await expect(page).toHaveURL(url);
    expect(await frameBoxes(page), `frame on ${url}`).toEqual(frame);
  }
});
