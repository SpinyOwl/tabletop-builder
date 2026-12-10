import { detectRuntime, type Platform } from "@ttb/platform";
import { createWebPlatform } from "@ttb/platform/web";

/**
 * The platform for where the app runs. The desktop one loads on demand, so
 * Tauri code never reaches the web build's first load.
 */
export async function createPlatform(scope: object = globalThis): Promise<Platform> {
  if (detectRuntime(scope) === "web") return createWebPlatform();
  const { createDesktopPlatform } = await import("@ttb/platform/desktop");
  return createDesktopPlatform();
}
