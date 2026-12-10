import type { Size } from "@ttb/core";

/** Paper sizes offered by name, portrait, in mm. */
export const PAPER_SIZES = {
  a4: { width: 210, height: 297 },
  a3: { width: 297, height: 420 },
  letter: { width: 215.9, height: 279.4 },
  legal: { width: 215.9, height: 355.6 },
} as const satisfies Record<string, Size>;

export type PaperName = keyof typeof PAPER_SIZES | "custom";

/** Name of a paper size, either way round; "custom" when it has none. */
export function paperName(paper: Size): PaperName {
  const short = Math.min(paper.width, paper.height);
  const long = Math.max(paper.width, paper.height);
  const found = Object.entries(PAPER_SIZES).find(
    ([, s]) => Math.abs(s.width - short) < 0.5 && Math.abs(s.height - long) < 0.5,
  );
  return (found?.[0] as PaperName | undefined) ?? "custom";
}
