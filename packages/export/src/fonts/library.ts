import { createFont, type Font } from "./fontkit";

/** A font file for one family, weight and style. */
export interface FontFile {
  family: string;
  weight: number;
  italic: boolean;
  bytes: Uint8Array;
  /** The face to take when `bytes` is a collection (.ttc). */
  postscriptName?: string | undefined;
}

interface Face {
  family: string;
  weight: number;
  italic: boolean;
  font: Font;
}

/** What a run of text asks for. */
export interface FontQuery {
  family: string;
  weight: number;
  italic: boolean;
}

const key = (family: string) => family.trim().toLowerCase();

/**
 * Parsed font files by family. A family may span several files (Fontsource
 * splits Noto by script), so a face is chosen per character: the requested
 * family, else the fallback family, then the right style and the nearest
 * weight among files that have the glyph.
 */
export class FontLibrary {
  private readonly families = new Map<string, Face[]>();

  constructor(private readonly fallbackFamily = "Noto Sans") {}

  /** Adds a file; unreadable files are skipped and reported as false. */
  add(file: FontFile): boolean {
    let font: Font;
    try {
      font = createFont(file.bytes, file.postscriptName);
    } catch {
      return false;
    }
    const faces = this.families.get(key(file.family)) ?? [];
    faces.push({ family: file.family, weight: file.weight, italic: file.italic, font });
    this.families.set(key(file.family), faces);
    return true;
  }

  has(family: string): boolean {
    return this.families.has(key(family));
  }

  /** The font that draws `codePoint` for the query, if any file covers it. */
  fontFor(query: FontQuery, codePoint: number): Font | undefined {
    for (const family of [query.family, this.fallbackFamily]) {
      const faces = (this.families.get(key(family)) ?? []).filter((f) =>
        f.font.hasGlyphForCodePoint(codePoint),
      );
      const best = closest(faces, query);
      if (best) return best.font;
    }
    return undefined;
  }
}

function closest(faces: Face[], query: FontQuery): Face | undefined {
  const score = (f: Face) =>
    (f.italic === query.italic ? 0 : 10_000) + Math.abs(f.weight - query.weight);
  return [...faces].sort((a, b) => score(a) - score(b))[0];
}
