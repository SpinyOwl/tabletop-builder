import { describe, expect, it } from "vitest";
import { isImplementation, measure } from "./pr-size.mjs";

const files = (n, lines, prefix = "src/f", ext = ".ts") =>
  Array.from({ length: n }, (_, i) => ({ path: `${prefix}${i}${ext}`, lines }));

describe("isImplementation", () => {
  it("skips tests, docs, configs, lockfiles and images", () => {
    for (const p of [
      "apps/web/src/a.test.tsx",
      "apps/web/e2e/smoke.spec.ts",
      "apps/web/src/test/renderApp.tsx",
      "docs/data-model.md",
      "README.md",
      "pnpm-lock.yaml",
      "apps/desktop/src-tauri/Cargo.lock",
      "apps/web/public/favicon.svg",
      "package.json",
      "tsconfig.base.json",
      ".github/workflows/ci.yml",
      "eslint.config.js",
      "apps/web/vite.config.ts",
      "apps/desktop/src-tauri/build.rs",
    ]) {
      expect(isImplementation(p), p).toBe(false);
    }
  });
  it("counts source code and styles", () => {
    for (const p of [
      "src/a.ts",
      "src/b.tsx",
      "src/app.css",
      "scripts/x.mjs",
      "src/main.rs",
      "index.html",
    ]) {
      expect(isImplementation(p), p).toBe(true);
    }
  });
});

describe("measure", () => {
  it("allows 15 small or 8 large files", () => {
    expect(measure(files(15, 100)).ok).toBe(true);
    expect(measure(files(8, 101)).ok).toBe(true);
  });
  it("allows a proportional mix of large and small files", () => {
    const mix = [...files(4, 300, "big"), ...files(7, 20)];
    expect(measure(mix)).toMatchObject({ large: 4, small: 7, used: 97, ok: true });
    const tooMany = [...files(4, 300, "big"), ...files(8, 20)];
    expect(measure(tooMany).ok).toBe(false);
  });
  it("rejects anything above the budget", () => {
    expect(measure(files(16, 10)).ok).toBe(false);
    expect(measure(files(9, 500)).ok).toBe(false);
  });
  it("ignores test files", () => {
    const withTests = [...files(15, 50), ...files(20, 500, "src/x", ".test.ts")];
    expect(measure(withTests).ok).toBe(true);
  });
});
