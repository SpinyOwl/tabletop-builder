import { describe, expect, it } from "vitest";
import { isImplementation, measure } from "./pr-size.mjs";

const files = (n, lines, prefix = "src/f", ext = ".ts") =>
  Array.from({ length: n }, (_, i) => ({ path: `${prefix}${i}${ext}`, lines }));

describe("isImplementation", () => {
  it("skips tests, docs, lockfiles and images", () => {
    for (const p of [
      "apps/web/src/a.test.tsx",
      "apps/web/e2e/smoke.spec.ts",
      "apps/web/src/test/renderApp.tsx",
      "docs/data-model.md",
      "README.md",
      "pnpm-lock.yaml",
      "apps/desktop/src-tauri/Cargo.lock",
      "apps/web/public/favicon.svg",
    ]) {
      expect(isImplementation(p), p).toBe(false);
    }
  });
  it("counts source, styles, configs and workflows", () => {
    for (const p of [
      "src/a.ts",
      "src/b.tsx",
      "src/app.css",
      "package.json",
      ".github/workflows/ci.yml",
    ]) {
      expect(isImplementation(p), p).toBe(true);
    }
  });
});

describe("measure", () => {
  it("allows 10 small or 5 large files", () => {
    expect(measure(files(10, 100)).ok).toBe(true);
    expect(measure(files(5, 101)).ok).toBe(true);
  });
  it("lets a large file count as two small ones", () => {
    const mix = [...files(3, 300, "big"), ...files(4, 20)];
    expect(measure(mix)).toMatchObject({ large: 3, small: 4, cost: 10, ok: true });
  });
  it("rejects anything above the budget", () => {
    expect(measure(files(11, 10)).ok).toBe(false);
    expect(measure(files(6, 500)).ok).toBe(false);
  });
  it("ignores test files", () => {
    const withTests = [...files(10, 50), ...files(20, 500, "src/x", ".test.ts")];
    expect(measure(withTests).ok).toBe(true);
  });
});
