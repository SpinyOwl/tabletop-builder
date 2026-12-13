import type { Tour, TourSide, TourStep } from "./types";

type ScreenStep =
  | "editor.tools"
  | "editor.canvas"
  | "editor.shape"
  | "editor.plies"
  | "editor.outline"
  | "editor.properties"
  | "deck.tools"
  | "deck.cards"
  | "deck.properties"
  | "table.tools"
  | "table.grid"
  | "print.tools"
  | "print.pages"
  | "print.properties"
  | "play.view"
  | "deck.outline"
  | "table.outline"
  | "table.properties"
  | "code.tools"
  | "code.source"
  | "code.elements"
  | "code.rules"
  | "code.properties"
  | "overview.tools"
  | "overview.page"
  | "resources.tools"
  | "resources.page"
  | "project.properties";

/** A step whose title and text are the messages `tour.<name>.title` and `tour.<name>.text`. */
function step(name: ScreenStep, target: string, side: TourSide, more: Partial<TourStep> = {}) {
  const fields = { title: `tour.${name}.title`, text: `tour.${name}.text` } as const;
  return { id: name, target, side, ...fields, ...more } satisfies TourStep;
}

const EXPLORER = { reveal: "view.explorer" };
const PROPERTIES = { reveal: "view.properties" };

const EDITOR: Tour = {
  id: "screen.editor",
  steps: [
    step("editor.tools", "tools", "bottom", {
      keys: { select: "editor.tool.select", hand: "editor.tool.hand" },
    }),
    step("editor.canvas", "view", "inside", { keys: { fit: "editor.fit" } }),
    step("editor.shape", "shape-mode", "bottom"),
    step("editor.plies", "plies", "right", EXPLORER),
    step("editor.outline", "outline", "right", EXPLORER),
    step("editor.properties", "properties", "left", PROPERTIES),
  ],
};

const DECK: Tour = {
  id: "screen.deck",
  steps: [
    step("deck.tools", "deck-tools", "bottom"),
    step("deck.cards", "view", "inside", {
      keys: { flip: "viewer.flip", more: "deck.copyMore", edit: "deck.edit" },
    }),
    step("deck.outline", "outline", "right", EXPLORER),
    step("deck.properties", "properties", "left", PROPERTIES),
  ],
};

const TABLE: Tour = {
  id: "screen.table",
  steps: [
    step("table.tools", "table-tools", "bottom"),
    step("table.grid", "view", "inside", { keys: { edit: "table.edit", fill: "table.fillDown" } }),
    step("table.outline", "outline", "right", EXPLORER),
    step("table.properties", "properties", "left", PROPERTIES),
  ],
};

/** HTML markup and CSS tabs: the same frame, the structure lists elements or rules. */
function codeTour(id: string, outline: "code.elements" | "code.rules"): Tour {
  return {
    id,
    steps: [
      step("code.tools", "code-tools", "bottom"),
      step("code.source", "view", "inside"),
      step(outline, "outline", "right", EXPLORER),
      step("code.properties", "properties", "left", PROPERTIES),
    ],
  };
}

const MARKUP = codeTour("screen.markup", "code.elements");
const STYLESHEET = codeTour("screen.stylesheet", "code.rules");

const OVERVIEW: Tour = {
  id: "screen.overview",
  steps: [
    step("overview.tools", "page-tools", "bottom"),
    step("overview.page", "view", "inside"),
    step("project.properties", "properties", "left", PROPERTIES),
  ],
};

const RESOURCES: Tour = {
  id: "screen.resources",
  steps: [
    step("resources.tools", "page-tools", "bottom"),
    step("resources.page", "view", "inside"),
    step("project.properties", "properties", "left", PROPERTIES),
  ],
};

const PRINT: Tour = {
  id: "screen.print",
  steps: [
    step("print.tools", "print-tools", "bottom"),
    step("print.pages", "view", "inside"),
    step("print.properties", "properties", "left", PROPERTIES),
  ],
};

const PLAY: Tour = { id: "screen.play", steps: [step("play.view", "view", "inside")] };

/** Workbench page → its screen tour, by the route segment after the project id ("" = overview). */
const BY_PAGE: Record<string, Tour> = {
  "": OVERVIEW,
  c: EDITOR,
  d: DECK,
  t: TABLE,
  p: PRINT,
  play: PLAY,
  m: MARKUP,
  s: STYLESHEET,
  resources: RESOURCES,
};

/** The short tour of the screen at `pathname`, if that screen has one. */
export function screenTourFor(pathname: string): Tour | undefined {
  const page = /^\/p\/[^/]+(?:\/([^/]*))?/.exec(pathname);
  return page ? BY_PAGE[page[1] ?? ""] : undefined;
}
