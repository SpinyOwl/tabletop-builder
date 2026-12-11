import { useEffect, useState } from "react";
import type { Font, Project } from "@ttb/core";
import type { AssetStore } from "@ttb/platform";
import { usePlatform } from "../platform/context";

/** Uploaded font files added to the page (or being added), by asset id. */
const added = new Map<string, Promise<void>>();

async function addFace(font: Font, assets: AssetStore): Promise<void> {
  const bytes = await assets.get(font.asset!);
  if (!bytes) return;
  const face = new FontFace(font.family, bytes as Uint8Array<ArrayBuffer>, {
    weight: String(font.weight),
    style: font.style,
  });
  try {
    document.fonts.add(await face.load());
  } catch {
    // Not a font the browser reads: text keeps the fallback family.
  }
}

/**
 * Adds the project's uploaded fonts to the page so the canvas draws them;
 * returns a number that bumps once new faces are ready, so text gets re-measured.
 */
export function useProjectFonts(project: Project): number {
  const platform = usePlatform();
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (typeof FontFace === "undefined" || !document.fonts) return;
    const fresh = project.fonts.filter((f) => f.asset && !added.has(f.asset));
    for (const font of fresh) added.set(font.asset!, addFace(font, platform.assets));
    const pending = project.fonts.flatMap((f) => (f.asset ? [added.get(f.asset)!] : []));
    if (!pending.length) return;
    let alive = true;
    void Promise.all(pending).then(() => alive && setGeneration((v) => v + 1));
    return () => {
      alive = false;
    };
  }, [platform, project.fonts]);

  return generation;
}
