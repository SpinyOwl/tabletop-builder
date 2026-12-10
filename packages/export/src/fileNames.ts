import { cardField, fieldText, safeFileName, type CardScope } from "@ttb/core";

const PLACEHOLDER = /\{\{([^{}]+)\}\}/g;
/** `name:03` — a field padded with zeros to 3 digits. */
const PADDED = /^(.+):(0\d+)$/;

function placeholderValue(scope: CardScope, spec: string): string {
  const padded = PADDED.exec(spec.trim());
  const name = (padded?.[1] ?? spec).trim();
  const text = fieldText(cardField(scope, name)) ?? "";
  return padded ? text.padStart(Number(padded[2]), "0") : text;
}

/**
 * A card's file name without extension from the profile pattern:
 * `{{Name}}_{{$locale}}_{{$index:03}}` fills fields (columns, system fields,
 * project variables), pads `:0N` fields with zeros and drops characters
 * file systems refuse. Unknown fields become empty.
 */
export function cardFileStem(pattern: string, scope: CardScope): string {
  const filled = pattern.replace(PLACEHOLDER, (_, spec: string) => placeholderValue(scope, spec));
  return safeFileName(filled, `card_${scope.index}`);
}
