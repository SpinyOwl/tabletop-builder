import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Every test starts past the first-launch tour welcome; tour.spec.ts clears it.
  use: { baseURL: "http://localhost:4173", trace: "off", storageState: "e2e/skip-tour.json" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // The desktop app renders with WebKit on macOS and Linux: a smoke subset,
    // tagged @webkit, checks the editor, previews and export there.
    { name: "webkit", use: { ...devices["Desktop Safari"] }, grep: /@webkit/ },
  ],
  webServer: {
    command: "pnpm preview",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
