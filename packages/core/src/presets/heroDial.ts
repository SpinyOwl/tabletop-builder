import { createComponent, createGroup, createNode } from "../model/factory";
import { TextStyleSchema } from "../model/node";
import type { Project } from "../model/project";
import { parseRichText } from "../model/richtext";
import { updateJoint } from "../mechanics/edit";
import { addDeck, localTable } from "./htmlSamples";
import { dialPreset } from "./mechanics";
import { CARD_SIZES } from "./sizes";

const at = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });

/**
 * Sample "Hero with a dial": a hero card whose health dial starts at the
 * hero's {{Health}} and shows it through a window, in a deck of three heroes.
 */
export function addHeroDial(project: Project): void {
  const size = CARD_SIZES[0]!;
  const dial = dialPreset({ x: (size.width - 50) / 2, y: 34 });
  const card = createComponent("card", {
    name: "Hero",
    width: size.width,
    height: size.height,
    face: createGroup(
      [
        createNode({
          type: "rect",
          name: "Background",
          // Covers the bleed so trimming never leaves a white edge.
          transform: at(-3, -3),
          w: size.width + 6,
          h: size.height + 6,
          style: { fill: "#f4efe4" },
        }),
        ...dial.nodes,
        createNode({
          type: "text",
          name: "Name",
          transform: at(6, 7),
          box: { w: size.width - 12, h: 8, fit: "shrink" },
          content: parseRichText("{{Name}}"),
          textStyle: TextStyleSchema.parse({ font: "Noto Serif", size: 6, weight: 700 }),
          bind: { text: { kind: "template", template: "{{Name}}" } },
        }),
        createNode({
          type: "text",
          name: "Hint",
          transform: at(6, 18),
          box: { w: size.width - 12, h: 12, fit: "shrink" },
          content: parseRichText("Turn the dial to track health."),
          textStyle: TextStyleSchema.parse({ size: 3.2, fill: "#5b5b66" }),
        }),
      ],
      "Face",
    ),
  });
  dial.rig(card, { name: "Health dial" });
  updateJoint(card, card.parts[0]!.id, { start: "{{Health}}" });
  project.components.push(card);
  const table = localTable(
    "Heroes",
    [
      ["Name", "text"],
      ["Health", "number"],
      ["Count", "number"],
    ],
    [
      ["Knight", 9, 1],
      ["Rogue", 6, 1],
      ["Mage", 4, 1],
    ],
  );
  addDeck(project, "Heroes", card.id, table);
}
