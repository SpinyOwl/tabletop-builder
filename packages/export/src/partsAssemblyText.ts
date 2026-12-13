import type { Fastener, PlyMaterial } from "@ttb/core";

/** Words of the assembly sheet in one language. */
export interface PartsAssemblyText {
  title: string;
  cutOut: string;
  windows: string;
  holes: string;
  turn: (part: string, fastener: Fastener["kind"]) => string;
  slide: (part: string) => string;
  /** One layer in the stacking step: its number, name, material and thickness. */
  layer: (n: number, name: string, material: string, thickness: number) => string;
  layers: (list: string) => string;
  materials: Record<PlyMaterial, string>;
  check: string;
  need: string;
  fasteners: Record<Exclude<Fastener["kind"], "none">, (count: number, hole: number) => string>;
}

const EN: PartsAssemblyText = {
  title: "Assembly",
  cutOut: "Cut out the base and the parts along the outer lines.",
  windows: "Cut out the windows.",
  holes: "Pierce the marked holes in the base and the parts.",
  turn: (part, fastener) =>
    fastener === "none"
      ? `Glue «${part}» at its centre mark to the base so it turns.`
      : `Line up «${part}» with the hole in the base and push a ${fastener === "brad" ? "brad" : "grommet"} through both.`,
  slide: (part) => `Put «${part}» in place on the base so it slides along its track.`,
  layer: (n, name, material, thickness) => `${n} «${name}» (${material}, ${thickness} mm)`,
  layers: (list) =>
    `Stack the layers from the bottom (the piece codes end with the number): ${list}. Glue each layer to the one below, but not where a part moves.`,
  materials: { paper: "paper", board: "board", foam: "foam board", film: "film" },
  check: "Check that every part turns or slides freely.",
  need: "You need:",
  fasteners: {
    brad: (n, hole) => `${n} × brad (paper fastener), hole ${hole} mm`,
    grommet: (n, hole) => `${n} × grommet, hole ${hole} mm`,
  },
};

const RU: PartsAssemblyText = {
  title: "Сборка",
  cutOut: "Вырежьте основу и части по внешним линиям.",
  windows: "Вырежьте окна.",
  holes: "Проколите отмеченные отверстия в основе и частях.",
  turn: (part, fastener) =>
    fastener === "none"
      ? `Приклейте «${part}» к основе в центральной метке так, чтобы деталь вращалась.`
      : `Совместите «${part}» с отверстием в основе и вставьте ${fastener === "brad" ? "гвоздик" : "люверс"} в оба.`,
  slide: (part) => `Установите «${part}» на основу так, чтобы деталь скользила по своей дорожке.`,
  layer: (n, name, material, thickness) =>
    `${n} «${name}» (${material}, ${String(thickness).replace(".", ",")} мм)`,
  layers: (list) =>
    `Сложите слои снизу вверх (номер — последняя цифра кода детали): ${list}. Приклейте каждый слой к нижнему, кроме мест, где ходит часть.`,
  materials: { paper: "бумага", board: "картон", foam: "пенокартон", film: "плёнка" },
  check: "Проверьте, что все части свободно вращаются или скользят.",
  need: "Понадобится:",
  fasteners: {
    brad: (n, hole) => `${n} × гвоздик (канцелярский), отверстие ${hole} мм`,
    grommet: (n, hole) => `${n} × люверс, отверстие ${hole} мм`,
  },
};

const TEXTS: Record<string, PartsAssemblyText> = { en: EN, ru: RU };

/** The sheet's words in the export language (its first subtag), English if there are none. */
export function partsAssemblyText(locale: string): PartsAssemblyText {
  return TEXTS[locale.split("-")[0]!.toLowerCase()] ?? EN;
}
