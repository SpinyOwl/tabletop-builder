import { defineProject } from "vitest/config";
import react from "@vitejs/plugin-react";

// Served from the domain root on Cloudflare Pages and by Tauri on desktop.
export default defineProject({
  plugins: [react()],
  base: "/",
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? "0.0.0"),
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? "local").slice(0, 7)),
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: { target: "es2022", sourcemap: true },
  test: {
    name: "web",
    environment: "jsdom",
    // One jsdom per worker instead of per file: about 40% faster.
    pool: "vmThreads",
    setupFiles: ["src/test/webCrypto.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
