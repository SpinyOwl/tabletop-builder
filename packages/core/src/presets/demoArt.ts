/** A picture the demo project ships with: an SVG file, so it needs no download. */
export interface DemoImage {
  /** File name; also how the demo finds the asset again. */
  name: string;
  svg: string;
}

const svg = (body: string, height = 100) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${height}">${body}</svg>`;

/** Game logo: a pine in a gold ring on forest green. */
const LOGO = svg(
  `<circle cx="50" cy="50" r="48" fill="#2f5d3a"/>` +
    `<circle cx="50" cy="50" r="42" fill="none" stroke="#c9a227" stroke-width="4"/>` +
    `<path d="M50 18 72 52H60l14 20H26l14-20H28z" fill="#a3c98a"/>` +
    `<rect x="46" y="72" width="8" height="12" fill="#8a5a2b"/>`,
);

/** A bust under a hood or a beard, on a coloured ground. */
function portrait(ground: string, cloak: string, extra: string): string {
  return svg(
    `<rect width="100" height="130" fill="${ground}"/>` +
      `<path d="M14 130c4-30 18-44 36-44s32 14 36 44z" fill="${cloak}"/>` +
      `<circle cx="50" cy="58" r="20" fill="#f1c9a5"/>` +
      `<circle cx="43" cy="56" r="2" fill="#3a2a20"/><circle cx="57" cy="56" r="2" fill="#3a2a20"/>` +
      extra,
    130,
  );
}

const RANGER = portrait(
  "#cfe3c3",
  "#3f6b3a",
  `<path d="M26 64c0-26 10-38 24-38s24 12 24 38c-6-14-14-20-24-20s-18 6-24 20z" fill="#2f5d3a"/>`,
);

const DRUID = portrait(
  "#e8dcc2",
  "#7a5230",
  `<path d="M34 64c2 20 8 30 16 30s14-10 16-30c-6 6-26 6-32 0z" fill="#b9b2a5"/>` +
    `<path d="M30 46c4-12 12-16 20-16s16 4 20 16c-8-4-32-4-40 0z" fill="#b9b2a5"/>`,
);

/** Custom icons: single-colour shapes the text tints. */
const ACORN = svg(
  `<path d="M22 40c0-12 12-20 28-20s28 8 28 20z" fill="#8a5a2b"/>` +
    `<rect x="47" y="8" width="6" height="14" rx="3" fill="#8a5a2b"/>` +
    `<path d="M28 42h44c0 26-10 44-22 50-12-6-22-24-22-50z" fill="#c9a227"/>`,
);

const PAW = svg(
  `<ellipse cx="50" cy="66" rx="22" ry="18" fill="#5d4037"/>` +
    `<circle cx="24" cy="42" r="9" fill="#5d4037"/><circle cx="40" cy="26" r="9" fill="#5d4037"/>` +
    `<circle cx="60" cy="26" r="9" fill="#5d4037"/><circle cx="76" cy="42" r="9" fill="#5d4037"/>`,
);

/** File names the demo refers to. */
export const DEMO_FILES = {
  logo: "logo.svg",
  ranger: "elda.svg",
  druid: "borin.svg",
  acorn: "acorn.svg",
  paw: "paw.svg",
  font: "Philosopher-Bold.ttf",
} as const;

const SOURCES: readonly [name: string, svg: string][] = [
  [DEMO_FILES.logo, LOGO],
  [DEMO_FILES.ranger, RANGER],
  [DEMO_FILES.druid, DRUID],
  [DEMO_FILES.acorn, ACORN],
  [DEMO_FILES.paw, PAW],
];

/** The demo's pictures; the font file comes from the app bundle. */
export const demoImages = (): DemoImage[] => SOURCES.map(([name, svg]) => ({ name, svg }));
