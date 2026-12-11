import { defineProject } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

/**
 * Offline: the service worker precaches the app, its lazy chunks and the export fonts
 * (.woff), and caches UI font subsets (.woff2) and the HTML engine (.wasm, over the
 * precache size limit) on first use. The page asks before it switches to a new
 * version (registerType "prompt", see app/UpdatePrompt.tsx).
 */
const pwa = VitePWA({
  registerType: "prompt",
  injectRegister: false,
  manifest: {
    name: "Tabletop Builder",
    short_name: "Tabletop",
    description: "Cards, decks, boards and tokens for tabletop games, ready to print.",
    lang: "ru",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f7",
    theme_color: "#3b5f93",
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,svg,woff}"],
    maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
    navigateFallback: "/index.html",
    runtimeCaching: [
      {
        urlPattern: ({ url }) => /\.(woff2|ttf)$/.test(url.pathname),
        handler: "CacheFirst",
        options: { cacheName: "ui-fonts", expiration: { maxEntries: 200 } },
      },
      {
        urlPattern: ({ url }) => url.pathname.endsWith(".wasm"),
        handler: "CacheFirst",
        options: { cacheName: "wasm", expiration: { maxEntries: 4 } },
      },
    ],
  },
});

// Served from the domain root on Cloudflare Pages and by Tauri on desktop.
export default defineProject({
  plugins: [react(), pwa],
  base: "/",
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? "0.0.0"),
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? "local").slice(0, 7)),
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    target: "es2022",
    sourcemap: true,
    // Monaco goes in chunks of its own so the bundle check can budget it apart.
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [{ name: "monaco", test: /node_modules[\\/].pnpm[\\/]monaco-editor/ }],
        },
      },
    },
  },
  test: {
    name: "web",
    environment: "jsdom",
    // One jsdom per worker instead of per file: about 40% faster.
    pool: "vmThreads",
    setupFiles: ["src/test/webCrypto.ts", "src/test/skipTour.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
