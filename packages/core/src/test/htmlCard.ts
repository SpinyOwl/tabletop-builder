import { createComponent, createGroup, createNode } from "../model/factory";
import type { Project } from "../model/project";

/** A markup and a card drawn by it, added to the project (tests only). */
export function htmlCardFixture(project: Project) {
  const markup = { id: "mk_1", name: "Spell", html: "", folder: undefined };
  const block = createNode({ type: "html", w: 10, h: 10, markup: markup.id });
  const component = createComponent("card", { name: "Spell", face: createGroup([block]) });
  project.markups.push(markup);
  project.components.push(component);
  return { component, markup };
}
