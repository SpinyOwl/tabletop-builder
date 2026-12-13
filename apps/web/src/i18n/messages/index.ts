import type { Locale } from "../locale";
import { backMessages } from "./backs";
import { codeMessages } from "./code";
import { conditionMessages } from "./conditions";
import { deckMessages } from "./deck";
import { desktopMessages } from "./desktop";
import { editorMessages } from "./editor";
import { gridMessages } from "./grid";
import { inspectorMessages } from "./inspector";
import { keysMessages } from "./keys";
import { libraryMessages } from "./library";
import { mechanicsMessages } from "./mechanics";
import { plyMessages } from "./plies";
import { printMessages } from "./print";
import { projectMessages } from "./project";
import { resourcesMessages } from "./resources";
import { shapeMessages } from "./shape";
import { shellMessages } from "./shell";
import { tableMessages } from "./table";
import { tourMessages } from "./tour";
import { translationsMessages } from "./translations";
import { workbenchMessages } from "./workbench";

/** Messages split by app area; each area adds its part here. */
const PARTS = [
  shellMessages,
  libraryMessages,
  projectMessages,
  editorMessages,
  inspectorMessages,
  gridMessages,
  resourcesMessages,
  workbenchMessages,
  tableMessages,
  deckMessages,
  conditionMessages,
  printMessages,
  translationsMessages,
  codeMessages,
  desktopMessages,
  mechanicsMessages,
  backMessages,
  keysMessages,
  tourMessages,
  shapeMessages,
  plyMessages,
] as const;

type KeysOf<P> = P extends { ru: infer R } ? keyof R : never;
export type MessageKey = KeysOf<(typeof PARTS)[number]>;

function merge(locale: Locale): Record<MessageKey, string> {
  return Object.assign({}, ...PARTS.map((p) => p[locale])) as Record<MessageKey, string>;
}

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  ru: merge("ru"),
  en: merge("en"),
};
