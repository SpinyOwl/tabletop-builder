import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createProject } from "../model/factory";
import { cardBack } from "./backs";

const project = createProject("p");
const deckBack = createComponent("card", { id: "back", name: "Back" });
project.components.push(deckBack);
const withBack = createComponent("card", { back: createGroup([], "Back") });
const plain = createComponent("card");

describe("cardBack", () => {
  it("prefers the deck's back component", () => {
    expect(cardBack(project, { back: "back" }, withBack)).toEqual({
      component: deckBack,
      side: "face",
    });
  });

  it("falls back to the card's own back side", () => {
    expect(cardBack(project, { back: "missing" }, withBack)).toEqual({
      component: withBack,
      side: "back",
    });
    expect(cardBack(project, undefined, withBack)?.side).toBe("back");
  });

  it("gives nothing when neither exists", () => {
    expect(cardBack(project, {}, plain)).toBeUndefined();
  });
});
