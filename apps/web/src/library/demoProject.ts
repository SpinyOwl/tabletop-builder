import {
  addDemoResources,
  createDemoProject,
  DEMO_FILES,
  demoImages,
  type Asset,
  type ContentLang,
  type Project,
} from "@ttb/core";
import type { Platform } from "@ttb/platform";
import { storeFile } from "../editor/images";
import fontUrl from "./demo/Philosopher-Bold.ttf?url";

interface DemoFile {
  name: string;
  mime: string;
  kind: Asset["kind"];
  bytes: Uint8Array;
}

async function demoFiles(): Promise<DemoFile[]> {
  const encoder = new TextEncoder();
  const images = demoImages().map(({ name, svg }) => ({
    name,
    mime: "image/svg+xml",
    kind: "image" as const,
    bytes: encoder.encode(svg),
  }));
  const font = await fontFile();
  return font ? [...images, font] : images;
}

/** The bundled display font; none when it can't be fetched (the demo then uses built-in fonts). */
async function fontFile(): Promise<DemoFile | undefined> {
  try {
    const response = await fetch(fontUrl);
    if (!response.ok) return undefined;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { name: DEMO_FILES.font, mime: "font/ttf", kind: "font", bytes };
  } catch {
    return undefined;
  }
}

/** The demo project with its pictures, font and icons stored as assets. */
export async function buildDemoProject(
  platform: Platform,
  name: string,
  lang: ContentLang,
): Promise<Project> {
  const project = createDemoProject(name, lang);
  const files = await demoFiles();
  const assets = await Promise.all(
    files.map((f) => storeFile(platform, { name: f.name, type: f.mime, data: f.bytes }, f.kind)),
  );
  addDemoResources(project, lang, new Map(assets.map((a, i) => [files[i]!.name, a])));
  return project;
}
