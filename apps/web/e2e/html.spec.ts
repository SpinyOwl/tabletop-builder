import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/** Bézier curve operators in the PDF's compressed page streams. */
function curveCount(pdf: string): number {
  const streams = [...pdf.matchAll(/stream\r?\n([\s\S]*?)endstream/g)];
  return streams.reduce((n, [, body]) => {
    try {
      const text = inflateSync(Buffer.from(body!, "latin1")).toString("latin1");
      return n + (text.match(/ c\n/g)?.length ?? 0);
    } catch {
      return n;
    }
  }, 0);
}

test("an HTML card is edited as code and prints to a vector PDF", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const sidebar = page.getByRole("complementary", { name: "Проект" });
  await sidebar.getByRole("button", { name: "Добавить" }).click();
  await sidebar.getByRole("menuitem", { name: "HTML-карта" }).click();
  await expect(page).toHaveURL(/\/m\/mk_/);
  const editor = page.getByTestId("monaco");
  await expect(editor.locator(".view-lines")).toContainText('class="card"');

  // Completion offers the project's fields inside {{…}}.
  await editor.locator(".view-lines").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("{{");
  await expect(page.locator(".suggest-widget")).toContainText("$index");
  await page.keyboard.press("Escape");

  // The preview draws the card and lists what the sanitiser removed.
  const preview = page.getByRole("region", { name: "Предпросмотр" });
  await expect(preview.locator("svg use").first()).toBeAttached();
  await page.keyboard.type("<script>x</script>");
  await expect(preview).toContainText("Тег удалён:script");

  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  await page.getByLabel("Что печатать").selectOption({ label: "HTML-карта" });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать", exact: true }).click();
  const pdf = await readFile(await (await download).path(), "latin1");
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(1);
  // Text drawn by Takumi arrives as glyph outlines: many Bézier curves.
  expect(curveCount(pdf)).toBeGreaterThan(100);
  // The <script> typed above is reported after the export too.
  await expect(page.getByRole("status").filter({ hasText: "HTML-карта.pdf" })).toContainText(
    "Проблем в HTML-блоках: 1",
  );
});

test("the HTML samples preset draws its decks with the HTML engine @webkit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /HTML-шаблоны/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Создать" }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Заклинания", { exact: true }).first().click();
  await expect(page.getByText("6 карт из 3 строк")).toBeVisible();
  // Glyphs drawn by Takumi arrive as <use> references inside the card faces.
  await expect(page.locator(".deck-card svg use").first()).toBeAttached({ timeout: 15_000 });
});

test("a click on the markup preview shows the clicked tag in the code", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const sidebar = page.getByRole("complementary", { name: "Проект" });
  await sidebar.getByRole("button", { name: "Добавить" }).click();
  await sidebar.getByRole("menuitem", { name: "HTML-карта" }).click();
  const editor = page.getByTestId("monaco");
  await expect(editor.locator(".view-lines")).toContainText('class="card"');
  const preview = page.getByRole("region", { name: "Предпросмотр" });
  // The first glyph drawn is the title's: <h1 class="title"> on line 18.
  await preview.locator("svg use").first().click({ force: true });
  await expect(editor.locator(".active-line-number")).toHaveText("18");
});

test("markup problems are underlined in the code with their messages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const sidebar = page.getByRole("complementary", { name: "Проект" });
  await sidebar.getByRole("button", { name: "Добавить" }).click();
  await sidebar.getByRole("menuitem", { name: "HTML-карта" }).click();
  const editor = page.getByTestId("monaco");
  await expect(editor.locator(".view-lines")).toContainText('class="card"');
  await editor.locator(".view-lines").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("<script>x</script>{{Nope}}");
  await page.keyboard.press("Escape");
  // The unknown field at once; the removed tag once the preview has drawn it.
  await expect(page.getByRole("region", { name: "Предпросмотр" })).toContainText("Тег удалён");
  await expect(editor.locator(".squiggly-warning")).toHaveCount(2);
  // F8 opens the next problem with its message, as hovering a squiggle does.
  await page.keyboard.press("Control+Home");
  await page.keyboard.press("F8");
  await expect(editor.locator(".marker-widget")).toContainText("Тег удалён: script");
  await page.keyboard.press("F8");
  await expect(editor.locator(".marker-widget")).toContainText("Нет такого поля");
});

test("an HTML deck prints to a PDF with Takumi glyph outlines @webkit", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /HTML-шаблоны/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Создать" }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Профили печати").click();
  await tree.getByText("A4", { exact: true }).click();
  const count = await page.getByText(/\d+ стр\., \d+ детал/).textContent();
  const pages = Number(/(\d+) стр\./.exec(count ?? "")?.[1]);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать", exact: true }).click();
  const pdf = await readFile(await (await download).path(), "latin1");
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(pages);
  expect(curveCount(pdf)).toBeGreaterThan(100);
});
