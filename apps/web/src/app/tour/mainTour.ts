import type { Project } from "@ttb/core";
import type { Tour, TourContext, TourSide, TourStep } from "./types";

/** Ids the main tour opens: the first deck with its template and table, a playable component, a print profile. */
export function mainTourContext(project: Project): TourContext {
  const deck = project.decks[0];
  const ids = {
    project: project.id,
    deck: deck?.id,
    template: deck?.template,
    table: deck?.table,
    hero: project.components.find((c) => c.joints.length > 0)?.id,
    profile: project.printProfiles[0]?.id,
  };
  return Object.fromEntries(
    Object.entries(ids).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
}

/** `/p/<project>/<section>/<id>` when the context has that id. */
function page(section: string, key: string) {
  return (c: TourContext) => (c[key] ? `/p/${c.project}/${section}/${c[key]}` : undefined);
}

type StepName =
  | "intro"
  | "tree"
  | "canvas"
  | "tools"
  | "tabs"
  | "outline"
  | "inspector"
  | "table"
  | "deck"
  | "play"
  | "playing"
  | "print"
  | "export"
  | "search";

/** A step whose title and text are the messages `tour.<name>.title` and `tour.<name>.text`. */
function step(name: StepName, side: TourSide, more: Partial<TourStep> = {}): TourStep {
  return { id: name, side, title: `tour.${name}.title`, text: `tour.${name}.text`, ...more };
}

/** The first-launch walk through the demo project: tree, editor, table, deck, Play, print, search. */
export const MAIN_TOUR: Tour = {
  id: "main",
  steps: [
    step("intro", "bottom", { route: (c) => `/p/${c.project}` }),
    step("tree", "right", { target: "explorer", reveal: "view.explorer" }),
    step("canvas", "inside", { route: page("c", "template"), target: "view" }),
    step("tools", "bottom", {
      target: "tools",
      keys: { select: "editor.tool.select", rect: "editor.tool.rect", text: "editor.tool.text" },
    }),
    step("tabs", "bottom", { target: "tabs" }),
    step("outline", "right", { target: "outline", reveal: "view.explorer" }),
    step("inspector", "left", { target: "properties", reveal: "view.properties" }),
    step("table", "inside", { route: page("t", "table"), target: "view" }),
    step("deck", "inside", { route: page("d", "deck"), target: "view" }),
    step("play", "bottom", {
      route: page("c", "hero"),
      target: "play",
      keys: { play: "editor.play" },
      advanceOnRoute: /\/play\//,
    }),
    step("playing", "inside", { target: "view" }),
    step("print", "inside", { route: page("p", "profile"), target: "view" }),
    step("export", "bottom", { target: "export", keys: { export: "app.export" } }),
    step("search", "bottom", { target: "search", keys: { palette: "app.palette" } }),
  ],
};
