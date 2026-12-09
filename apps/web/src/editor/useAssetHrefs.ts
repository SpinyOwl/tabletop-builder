import { useEffect, useState } from "react";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";

const cache = new Map<string, string>();

/** Blob URLs for project assets, loaded lazily from the platform asset store. */
export function useAssetHrefs(project: Project): (id: string) => string | undefined {
  const platform = usePlatform();
  const [, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    const missing = project.assets.filter((a) => !cache.has(a.id));
    if (!missing.length) return;
    void Promise.all(
      missing.map(async (a) => {
        const bytes = await platform.assets.get(a.id);
        if (bytes)
          cache.set(
            a.id,
            URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: a.mime })),
          );
      }),
    ).then(() => alive && setVersion((v) => v + 1));
    return () => {
      alive = false;
    };
  }, [platform, project.assets]);

  return (id) => cache.get(id);
}
