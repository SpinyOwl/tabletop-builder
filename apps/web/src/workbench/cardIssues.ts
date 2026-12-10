import { expandDeck, findNode, type Deck, type Project } from "@ttb/core";
import {
  cardContext,
  createContext,
  renderComponentSvg,
  renderIssues,
  type RenderContext,
  type RenderIssue,
} from "@ttb/render-svg";
import { canvasMeasure } from "../editor/measure";

/** A drawn card whose text does not fit or whose bound image has no file. */
export interface CardIssue {
  kind: RenderIssue["kind"];
  deck: string;
  /** 1-based position of the card in the deck. */
  card: number;
  /** Layer name, or its type when unnamed. */
  layer: string;
}

function issueContext(project: Project): RenderContext {
  const assets = new Set(project.assets.map((a) => a.id));
  return createContext({
    target: "editor",
    measure: canvasMeasure,
    icons: new Map(project.icons.map((i) => [i.code, i.asset])),
    keywords: new Map(project.keywords.map((k) => [k.name, k.style])),
    assetHref: (id) => (assets.has(id) ? id : undefined),
    idPrefix: "q",
  });
}

function deckIssues(project: Project, deck: Deck, base: RenderContext): CardIssue[] {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  const table = project.tables.find((t) => t.id === deck.table);
  const { cards } = expandDeck(project, deck, req);
  const date = new Date().toISOString().slice(0, 10);
  // Copies of a row draw the same card, so only the first copy is checked.
  return cards
    .filter((card) => card.copy === 1)
    .flatMap((card) => {
      const scope = { project, table, row: card.row, index: card.index, copy: 1, req, date };
      const ctx = cardContext(base, { ...scope, total: cards.length });
      const svg = renderComponentSvg(card.component, "face", ctx, { bleed: false });
      return renderIssues(svg).flatMap((issue): CardIssue[] => {
        const node = findNode(card.component.face, issue.node);
        // An empty image slot of the template is a design choice; only bound images are checked.
        if (issue.kind === "missingImage" && !node?.bind.asset) return [];
        const layer = node?.name ?? node?.type ?? issue.node;
        return [{ kind: issue.kind, deck: deck.id, card: card.index, layer }];
      });
    });
}

const cache = new WeakMap<Project, { fonts: number; issues: CardIssue[] }>();

/** Problems of every drawn card, cached per project version and font load. */
export function cardIssues(project: Project, fonts: number): CardIssue[] {
  const hit = cache.get(project);
  if (hit?.fonts === fonts) return hit.issues;
  const base = issueContext(project);
  const issues = project.decks.flatMap((deck) => deckIssues(project, deck, base));
  cache.set(project, { fonts, issues });
  return issues;
}
