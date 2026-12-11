---
name: run-app
description: Launch the Tabletop Builder web app (dev or production preview), open the demo project and take screenshots with Playwright. Use to see a change in the real app, for PR evidence, UI reviews and mocks.
---

# Run the app

## Start a server

| Need                                        | Command (repo root)                                                                                 | URL                     |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------- |
| Fast iteration, hot reload                  | `pnpm dev`                                                                                          | `http://localhost:5173` |
| What users and e2e get (production build)   | `pnpm build && pnpm preview`                                                                        | `http://localhost:4173` |
| A second build side by side (e.g. «before») | build in another worktree, then `pnpm --filter @ttb/web exec vite preview --port 4174 --strictPort` | `http://localhost:4174` |

Ports are strict: stop an old server first. Run the server in the background and wait for the URL to answer (`curl -sf <url>`), never `sleep` blindly.

## Get to a useful screen

- First launch shows the tour welcome. Skip it by seeding local storage before the page loads: `ttb:tour` = `{"main":{"state":"skipped"}}` (the same as `apps/web/e2e/skip-tour.json`).
- The library page has «Открыть демо»: a bilingual project with every component kind (deck «Заклинания», HTML deck, dial, standees, character sheet, tokens, hex map, arena, score track). Use it as the fixture for screenshots; e2e depend on its names.
- The UI language follows the browser; use `locale: "ru-RU"` unless the change is about English.

## Screenshot

Playwright and Chromium are preinstalled in cloud sessions (`require("playwright")` works from any directory); locally, `require("@playwright/test")` from `apps/web` gives the same `chromium`.

```js
// shoot.cjs — run with `node shoot.cjs`
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "ru-RU",
  });
  await context.addInitScript(() =>
    localStorage.setItem("ttb:tour", JSON.stringify({ main: { state: "skipped" } })),
  );
  const page = await context.newPage();
  await page.goto("http://localhost:4173/");
  await page.getByRole("button", { name: /Открыть демо/ }).click();
  const tree = page.getByRole("tree", { name: "Проект" });
  await tree.getByText("Заклинания", { exact: true }).first().click();
  await page.locator(".deck-face > svg").first().waitFor();
  await page.screenshot({ path: "/tmp/shots/deck.jpg", type: "jpeg", quality: 85 });
  await browser.close();
})();
```

The repository is an ES module package, so keep the script outside it (e.g. `/tmp/shots/`) or name it `.cjs`.

- Wait for what the screen shows (`expect(locator).toBeVisible()` or `locator.waitFor()`), not for time.
- Usual widths: 1440 (default), 1280 and 1024 for layout work, 2560 for wide screens.

## Mocks of proposed UI

For a UI proposal, change the live app instead of drawing: `page.evaluate` that inserts, moves or restyles DOM nodes and injects a `<style>`, then screenshot. Keep the mock script next to the plan page so it can be re-run after the app changes.
