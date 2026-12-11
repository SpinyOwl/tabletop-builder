import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/** Size and number of distinct byte values of a PNG's pixel data: a blank image has very few. */
function pngSummary(png: Buffer): { width: number; height: number; distinctBytes: number } {
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") {
      chunks.push(png.subarray(at + 8, at + 8 + length));
    }
    at += length + 12;
  }
  const pixels = inflateSync(Buffer.concat(chunks));
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    distinctBytes: new Set(pixels).size,
  };
}

test("a deck opens from the project tree and shows its cards @webkit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  // The deck shares its name with the table; Build comes after Data.
  await tree.getByText("Заклинания", { exact: true }).last().click();
  await expect(page).toHaveURL(/\/d\/d_/);
  await expect(page.getByText(/\d+ карт из \d+ строк/)).toBeVisible();
  await expect(page.locator(".deck-face > svg").first()).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Шаблон/ })).toBeVisible();
});

test("the deck tab shows backs and resizes its cards", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const toolbar = page.getByRole("toolbar", { name: "Колода" });
  await toolbar.getByRole("button", { name: "Обе" }).click();
  await expect(page.locator('.deck-grid[data-side="both"]')).toBeVisible();
  const first = page.locator(".deck-card").first();
  const before = (await first.boundingBox())!.width;
  await page.locator(".statusbar").getByLabel("Размер карт").fill("252");
  await expect.poll(async () => (await first.boundingBox())!.width).toBeGreaterThan(before);
});

test("the deck tab finds and groups cards", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  await expect(page.locator(".deck-card")).toHaveCount(3);
  await page.getByLabel("Найти карту").fill("лечение");
  await expect(page.locator(".deck-card")).toHaveCount(1);
  await page.getByLabel("Найти карту").fill("");
  await page.getByRole("button", { name: "Вид" }).click();
  await page.getByLabel("Группы").selectOption({ label: "Цена" });
  await expect(page.locator(".deck-group")).toHaveCount(3);
});

test("a selected deck card shows its row, and arrows move the selection", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const cards = page.getByRole("listbox", { name: "Заклинания" });
  await cards.getByRole("option").first().click();
  await expect(page.getByText("Данные строки")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(cards.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/card=3/);
});

test("a deck card opens large and turns over when dragged", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const first = page.getByRole("listbox", { name: "Заклинания" }).getByRole("option").first();
  await first.click();
  await page.keyboard.press("Enter");
  const viewer = page.getByRole("dialog");
  await expect(viewer.locator(".cv-front > svg")).toBeVisible();
  const box = (await viewer.locator(".cv-card").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 150, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(viewer.getByRole("button", { name: "Рубашка" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

test("a deck card saves as PNG, opens large on double click and in the editor on F2 @webkit", async ({
  page,
}) => {
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const first = page.getByRole("listbox", { name: "Заклинания" }).getByRole("option").first();
  await first.click({ button: "right" });
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Сохранить PNG карты" }).click();
  const file = await (await download).path();
  const bytes = await readFile(file);
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  const png = pngSummary(bytes);
  expect(png.height).toBeGreaterThan(png.width); // a portrait card at print DPI
  expect(png.width).toBeGreaterThan(500);
  expect(png.distinctBytes).toBeGreaterThan(32); // drawn, not blank
  await first.dblclick();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await first.focus();
  await page.keyboard.press("F2");
  await expect(page).toHaveURL(/\/c\/c_/);
});

test("copies of a deck card change from the tile", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const count = page.getByText(/\d+ карт из \d+ строк/);
  const before = Number((await count.textContent())!.split(" ")[0]);
  const first = page.getByRole("listbox", { name: "Заклинания" }).getByRole("option").first();
  await first.hover();
  await first.getByRole("button", { name: "Добавить копию" }).click();
  await expect(count).toHaveText(new RegExp(`^${before + 1} карт`));
  await first.focus();
  await page.keyboard.press("-");
  await expect(count).toHaveText(new RegExp(`^${before} карт`));
});

test("the palette opens a deck card by name and adds a copy to it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const count = page.getByText(/\d+ карт из \d+ строк/);
  const before = Number((await count.textContent())!.split(" ")[0]);
  const palette = page.getByRole("combobox", { name: "Найти ресурс или команду" });
  await page.keyboard.press("Control+k");
  await palette.fill("открыть карту");
  await palette.press("Enter");
  await palette.fill("лечение");
  await palette.press("Enter");
  const viewer = page.getByRole("dialog", { name: /Лечение/ });
  await expect(viewer.locator(".cv-front > svg")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await palette.fill("добавить копию");
  await palette.press("Enter");
  await expect(count).toHaveText(new RegExp(`^${before + 1} карт`));
});

test("a dealt hand repeats by its seed and deals again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Раздать руку" }).click();
  const hand = page.getByRole("dialog", { name: "Рука" });
  await hand.getByLabel("Карт в руке").fill("3");
  await expect(hand.locator(".hand-card > svg")).toHaveCount(3);
  const seed = hand.getByLabel("Сид");
  await seed.fill("2024");
  const names = () =>
    hand.locator(".hand-card").evaluateAll((els) => els.map((el) => el.ariaLabel));
  const first = await names();
  await hand.getByRole("button", { name: "Раздать ещё" }).click();
  await expect(seed).not.toHaveValue("2024");
  await seed.fill("2024");
  await expect.poll(names).toEqual(first);
  await page.keyboard.press("Escape");
  await expect(hand).toBeHidden();
});

test("the deck tool bar keeps one row and the card count moves to the status bar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  await page
    .getByRole("tree", { name: "Проект" })
    .getByText("Заклинания", { exact: true })
    .last()
    .click();
  const toolbar = page.getByRole("toolbar", { name: "Колода" });
  await expect(toolbar).toBeVisible();
  expect((await toolbar.boundingBox())!.height).toBeLessThanOrEqual(41);
  await expect(page.locator(".wb-status").getByText("6 карт из 3 строк")).toBeVisible();
  // The deal button keeps its name when its label is dropped.
  await expect(toolbar.getByRole("button", { name: "Раздать руку" })).toBeVisible();
  // Nothing is cut off: the bar fits its width with the properties panel open.
  const overflow = await toolbar.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
