import {
  cardField,
  evaluateBinding,
  fieldText,
  translate,
  type CardScope,
  type Project,
} from "@ttb/core";
import type { RenderContext } from "./context";

/** Asset id of a bound image value, which may be an asset id or its file name. */
function assetId(project: Project, ref: string): string | undefined {
  return project.assets.find((a) => a.id === ref || a.name === ref)?.id;
}

/**
 * Render context of one card: {{fields}}, {{t:key}}, bound properties and
 * image names resolve against the card's row, deck position and language.
 */
export function cardContext(base: RenderContext, scope: CardScope): RenderContext {
  return {
    ...base,
    locale: scope.req.locale,
    resolveField: (name) => fieldText(cardField(scope, name)),
    translate: (key) => fieldText(translate(scope.project, key, scope.req)),
    evaluate: (binding) =>
      fieldText({ value: evaluateBinding(binding, scope) ?? null, missing: false }),
    assetHref: (ref) => {
      const id = assetId(scope.project, ref);
      return id === undefined ? undefined : base.assetHref(id);
    },
  };
}
