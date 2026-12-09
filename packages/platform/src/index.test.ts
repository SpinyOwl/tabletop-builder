import { describe, expect, it } from "vitest";
import { detectRuntime } from "./index";

describe("detectRuntime", () => {
  it("is web by default", () => {
    expect(detectRuntime({})).toBe("web");
  });

  it("is desktop inside Tauri", () => {
    expect(detectRuntime({ __TAURI_INTERNALS__: {} })).toBe("desktop");
  });
});
