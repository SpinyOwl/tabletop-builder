import { ExprError, tokenize, type Token } from "./tokens";

export type BinaryOp =
  "or" | "and" | "==" | "!=" | "<" | "<=" | ">" | ">=" | "contains" | "+" | "-" | "*" | "/" | "%";

export type ExprNode =
  | { kind: "literal"; value: string | number | boolean | null }
  | { kind: "field"; name: string }
  | { kind: "not"; operand: ExprNode }
  | { kind: "negate"; operand: ExprNode }
  | { kind: "binary"; op: BinaryOp; left: ExprNode; right: ExprNode };

/** Word and symbol spellings of each binary operator, by precedence level (loosest first). */
const LEVELS: Record<string, BinaryOp>[] = [
  { or: "or", "||": "or" },
  { and: "and", "&&": "and" },
  {
    "==": "==",
    "=": "==",
    "!=": "!=",
    "<": "<",
    "<=": "<=",
    ">": ">",
    ">=": ">=",
    contains: "contains",
  },
  { "+": "+", "-": "-" },
  { "*": "*", "/": "/", "%": "%" },
];

const KEYWORDS: Record<string, string | number | boolean | null> = {
  true: true,
  false: false,
  null: null,
};

class Parser {
  private i = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.i]!;
  }

  private take(): Token {
    return this.tokens[this.i++]!;
  }

  private operatorAt(level: number): BinaryOp | undefined {
    const t = this.peek();
    if (t.kind !== "op" && t.kind !== "name") return undefined;
    return LEVELS[level]![t.value.toLowerCase()];
  }

  parse(): ExprNode {
    const node = this.binary(0);
    const rest = this.peek();
    if (rest.kind !== "end") throw new ExprError("Unexpected text", rest.at);
    return node;
  }

  private binary(level: number): ExprNode {
    if (level === LEVELS.length) return this.unary();
    if (level === 2) return this.comparison();
    let left = this.binary(level + 1);
    for (let op = this.operatorAt(level); op; op = this.operatorAt(level)) {
      this.take();
      left = { kind: "binary", op, left, right: this.binary(level + 1) };
    }
    return left;
  }

  /** Comparisons don't chain: `a < b < c` is an error. */
  private comparison(): ExprNode {
    const left = this.notExpr();
    const op = this.operatorAt(2);
    if (!op) return left;
    this.take();
    return { kind: "binary", op, left, right: this.notExpr() };
  }

  private notExpr(): ExprNode {
    const t = this.peek();
    if ((t.kind === "op" && t.value === "!") || (t.kind === "name" && t.value === "not")) {
      this.take();
      return { kind: "not", operand: this.notExpr() };
    }
    return this.binary(3);
  }

  private unary(): ExprNode {
    const t = this.peek();
    if (t.kind === "op" && t.value === "-") {
      this.take();
      return { kind: "negate", operand: this.unary() };
    }
    return this.primary();
  }

  private primary(): ExprNode {
    const t = this.take();
    if (t.kind === "number" || t.kind === "string") return { kind: "literal", value: t.value };
    if (t.kind === "name") {
      return t.value in KEYWORDS
        ? { kind: "literal", value: KEYWORDS[t.value]! }
        : { kind: "field", name: t.value };
    }
    if (t.kind === "op" && t.value === "(") {
      const inner = this.binary(0);
      const close = this.take();
      if (close.kind !== "op" || close.value !== ")") throw new ExprError('Expected ")"', close.at);
      return inner;
    }
    throw new ExprError(t.kind === "end" ? "Unexpected end" : "Unexpected text", t.at);
  }
}

/**
 * Parses the "advanced" expression of a binding or a deck filter, e.g.
 * `cost > 0 and [Card type] = "spell"`. No code runs: the result is a tree
 * that `evaluate` walks.
 */
export function parseExpr(src: string): ExprNode {
  return new Parser(tokenize(src)).parse();
}
