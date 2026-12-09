import { createContext, use } from "react";
import type { Platform } from "@ttb/platform";

export const PlatformContext = createContext<Platform | null>(null);

export function usePlatform(): Platform {
  const p = use(PlatformContext);
  if (!p) throw new Error("usePlatform must be used inside <PlatformContext>");
  return p;
}
