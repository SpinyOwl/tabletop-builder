import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["packages/*", { test: { name: "scripts", include: ["scripts/**/*.test.mjs"] } }],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov", "json-summary"],
      include: ["packages/*/src/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.d.ts"],
      // Floors, not goals: CI fails if coverage drops below them.
      thresholds: { lines: 70, functions: 70, statements: 70, branches: 60 },
    },
  },
});
