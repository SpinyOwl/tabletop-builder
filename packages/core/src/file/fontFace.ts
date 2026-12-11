import { splitExtension } from "./names";

/** Family, weight and style of a font file, as the project lists it. */
export interface FontFaceInfo {
  family: string;
  weight: number;
  style: "normal" | "italic";
}

/** Weights named in style words, longest first so "ExtraBold" wins over "Bold". */
const WEIGHT_WORDS: readonly [word: string, weight: number][] = [
  ["extralight", 200],
  ["ultralight", 200],
  ["extrabold", 800],
  ["ultrabold", 800],
  ["semibold", 600],
  ["demibold", 600],
  ["regular", 400],
  ["medium", 500],
  ["normal", 400],
  ["light", 300],
  ["heavy", 900],
  ["black", 900],
  ["thin", 100],
  ["bold", 700],
];

/** Weight and style read from a style name such as "Bold Italic"; regular when nothing matches. */
export function faceFromStyleName(name: string): Omit<FontFaceInfo, "family"> {
  const lower = name.toLowerCase().replace(/[\s_-]/g, "");
  const style = /italic|oblique/.test(lower) ? "italic" : "normal";
  const weight = WEIGHT_WORDS.find(([word]) => lower.includes(word))?.[1] ?? 400;
  return { weight, style };
}

/** Family, weight and style guessed from a file name like "Philosopher-BoldItalic.ttf". */
export function faceFromFileName(fileName: string): FontFaceInfo {
  const [base] = splitExtension(fileName.replace(/^.*[\\/]/, ""));
  const dash = base.lastIndexOf("-");
  const family = dash > 0 ? base.slice(0, dash).trim() : base;
  return { family: family || base, ...faceFromStyleName(dash > 0 ? base.slice(dash + 1) : "") };
}
