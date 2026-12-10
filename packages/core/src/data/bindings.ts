import type { Binding } from "../model/binding";
import type { Scalar } from "../model/common";
import { translate } from "../locale/localize";
import { cardField, fieldText, type CardScope } from "./cardFields";
import { conditionsHold, evaluate, ExprError, parseExpr } from "./expr/index";
import { lookupValue } from "./lookup";

const PLACEHOLDER = /\{\{([^{}]+)\}\}/g;
const TRANSLATION_PREFIX = "t:";

/** One {{…}} of a card: a translation key, else a field; unknown ones stay as written. */
function placeholderText(scope: CardScope, name: string): string | undefined {
  if (name.startsWith(TRANSLATION_PREFIX)) {
    const key = name.slice(TRANSLATION_PREFIX.length).trim();
    return fieldText(translate(scope.project, key, scope.req));
  }
  return fieldText(cardField(scope, name));
}

/** Fills {{name}} and {{t:key}} placeholders with the card's values. */
export function fillTemplate(template: string, scope: CardScope): string {
  return template.replace(
    PLACEHOLDER,
    (match, name: string) => placeholderText(scope, name.trim()) ?? match,
  );
}

function expressionValue(expr: string, scope: CardScope): Scalar | undefined {
  try {
    return evaluate(parseExpr(expr), (name) => cardField(scope, name)?.value);
  } catch (error) {
    if (error instanceof ExprError) return undefined;
    throw error;
  }
}

/**
 * Value of a bound node property on a card. Undefined leaves the property as
 * designed: a broken expression, a missing lookup row.
 */
export function evaluateBinding(binding: Binding, scope: CardScope): Scalar | undefined {
  switch (binding.kind) {
    case "template":
      return fillTemplate(binding.template, scope);
    case "lookup":
      return lookupValue(scope.project, binding, fillTemplate(binding.key, scope), scope.req)
        ?.value;
    case "expr":
      return expressionValue(binding.expr, scope);
    case "when":
      return conditionsHold(
        binding.conditions,
        binding.combine,
        (name) => cardField(scope, name)?.value,
      );
  }
}
