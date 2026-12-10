/** Error in an expression, with the character position it was found at. */
export class ExprError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(`${message} (at ${position + 1})`);
    this.name = "ExprError";
  }
}

export type Token =
  | { kind: "number"; value: number; at: number }
  | { kind: "string"; value: string; at: number }
  | { kind: "name"; value: string; at: number }
  | { kind: "op"; value: string; at: number }
  | { kind: "end"; at: number };

const OPERATORS = [
  "==",
  "!=",
  "<=",
  ">=",
  "&&",
  "||",
  "<",
  ">",
  "=",
  "!",
  "+",
  "-",
  "*",
  "/",
  "%",
  "(",
  ")",
];
const NAME_START = /[A-Za-z_$Ѐ-ӿ]/;
const NAME_PART = /[\w$.Ѐ-ӿ]/;

function readWhile(src: string, from: number, test: (ch: string) => boolean): number {
  let i = from;
  while (i < src.length && test(src[i]!)) i++;
  return i;
}

function readString(src: string, at: number): { token: Token; next: number } {
  const quote = src[at]!;
  let value = "";
  let i = at + 1;
  while (i < src.length && src[i] !== quote) {
    if (src[i] === "\\" && i + 1 < src.length) i++;
    value += src[i];
    i++;
  }
  if (i >= src.length) throw new ExprError("Unclosed text", at);
  return { token: { kind: "string", value, at }, next: i + 1 };
}

/** `[Field name]`: a name that may hold spaces. */
function readBracketName(src: string, at: number): { token: Token; next: number } {
  const close = src.indexOf("]", at);
  if (close < 0) throw new ExprError("Unclosed [name]", at);
  return { token: { kind: "name", value: src.slice(at + 1, close).trim(), at }, next: close + 1 };
}

function readToken(src: string, at: number): { token: Token; next: number } {
  const ch = src[at]!;
  if (ch === '"' || ch === "'") return readString(src, at);
  if (ch === "[") return readBracketName(src, at);
  if (/\d/.test(ch)) {
    const next = readWhile(src, at, (c) => /[\d.]/.test(c));
    return { token: { kind: "number", value: Number(src.slice(at, next)), at }, next };
  }
  if (NAME_START.test(ch)) {
    const next = readWhile(src, at, (c) => NAME_PART.test(c));
    return { token: { kind: "name", value: src.slice(at, next), at }, next };
  }
  const op = OPERATORS.find((o) => src.startsWith(o, at));
  if (!op) throw new ExprError(`Unexpected "${ch}"`, at);
  return { token: { kind: "op", value: op, at }, next: at + op.length };
}

/** Splits an expression into tokens; spaces only separate them. */
export function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = readWhile(src, 0, (c) => /\s/.test(c));
  while (i < src.length) {
    const { token, next } = readToken(src, i);
    tokens.push(token);
    i = readWhile(src, next, (c) => /\s/.test(c));
  }
  tokens.push({ kind: "end", at: src.length });
  return tokens;
}
