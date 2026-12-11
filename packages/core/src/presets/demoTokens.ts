import type { CustomShape } from "../model/shape";
import type { Template } from "../model/template";
import type { Project } from "../model/project";
import { findTemplatePreset } from "./templates";
import type { DemoText } from "./demoText";
import { localTable } from "./htmlSamples";
import { type ContentLang, localizeTemplate, rewriteTexts } from "./presetText";
import { addTokenSet } from "./tokenSet";

/** A shield outline 22 × 25 mm, and the ring drawn 2 mm inside it. */
const SHIELD = {
  width: 22,
  height: 25,
  ring: "M11 2.2L20 5.2V11.3C20 17 16.2 21.2 11 22.9C5.8 21.2 2 17 2 11.3V5.2Z",
};

const corner = (x: number, y: number) => ({ x, y, type: "corner" as const, radius: 0 });

/** The shield's right half, mirrored left to right: editing one side shapes both. */
const shieldShape = (): CustomShape => ({
  kind: "custom",
  mirror: "x",
  contours: [
    {
      points: [
        corner(11, 0),
        corner(22, 3.75),
        { ...corner(22, 11.25), out: { x: 22, y: 18.1 } },
        { ...corner(11, 25), in: { x: 17.2, y: 23.1 } },
      ],
    },
  ],
});

/** A token preset under its own name, its {{Name}} label replaced by that name. */
function namedToken(presetId: string, name: string, lang: ContentLang): Template {
  const token = localizeTemplate(findTemplatePreset(presetId)!.build(), lang);
  rewriteTexts(token, (markup) => (markup === "{{Name}}" ? name : markup));
  token.name = name;
  return token;
}

/** A round token cut along a custom outline: a shield. */
function shieldToken(name: string, lang: ContentLang): Template {
  const token = namedToken("token", name, lang);
  const [dw, dh] = [SHIELD.width - token.width, SHIELD.height - token.height];
  token.width = SHIELD.width;
  token.height = SHIELD.height;
  token.shape = shieldShape();
  for (const node of token.face.children) {
    if (node.type === "path") node.d = SHIELD.ring;
    if (node.type === "rect") Object.assign(node, { w: node.w + dw, h: node.h + dh });
    if (node.type === "text") node.transform.y = SHIELD.height * 0.3;
  }
  return token;
}

/**
 * Demo tokens: a hex camp, a shield with a custom outline, a double-sided
 * warden (wounded on the back) and a set of resource tokens from a table.
 */
export function addDemoTokens(project: Project, text: DemoText, lang: ContentLang): void {
  const { tokens, resources } = text;
  project.templates.push(
    namedToken("token-hex-30", tokens.camp, lang),
    shieldToken(tokens.shield, lang),
    namedToken("token-double", tokens.warden, lang),
  );
  const { name, count } = resources.columns;
  const table = localTable(
    resources.name,
    [
      [name, "text"],
      [count, "number"],
    ],
    resources.rows.map((r) => [...r]),
  );
  project.tables.push(table);
  addTokenSet(project, table.id, resources.name, lang);
}
