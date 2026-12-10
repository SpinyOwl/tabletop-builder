import { describe, expect, it } from "vitest";
import { parseExpr } from "./parse";
import { ExprError, tokenize } from "./tokens";

describe("tokenize", () => {
  it("reads numbers, text, names and operators", () => {
    const kinds = tokenize(`cost >= 2.5 and [Card type] != 'a\\'b' || $index`).map((t) =>
      t.kind === "end" ? "end" : `${t.kind}:${t.value}`,
    );
    expect(kinds).toEqual([
      "name:cost",
      "op:>=",
      "number:2.5",
      "name:and",
      "name:Card type",
      "op:!=",
      "string:a'b",
      "op:||",
      "name:$index",
      "end",
    ]);
  });

  it("reads Cyrillic names", () => {
    expect(tokenize("стоимость")[0]).toMatchObject({ kind: "name", value: "стоимость" });
  });

  it("reports bad input with its position", () => {
    expect(() => tokenize('"open')).toThrow(ExprError);
    expect(() => tokenize("a # b")).toThrow("(at 3)");
    expect(() => tokenize("[open")).toThrow(ExprError);
  });
});

describe("parseExpr", () => {
  it("binds and tighter than or, comparison tighter than and", () => {
    expect(parseExpr("a or b and c > 1")).toEqual({
      kind: "binary",
      op: "or",
      left: { kind: "field", name: "a" },
      right: {
        kind: "binary",
        op: "and",
        left: { kind: "field", name: "b" },
        right: {
          kind: "binary",
          op: ">",
          left: { kind: "field", name: "c" },
          right: { kind: "literal", value: 1 },
        },
      },
    });
  });

  it("reads keywords, not, negation and parentheses", () => {
    expect(parseExpr("not true")).toEqual({
      kind: "not",
      operand: { kind: "literal", value: true },
    });
    expect(parseExpr("-(1 + x)")).toMatchObject({ kind: "negate", operand: { op: "+" } });
    expect(parseExpr("null")).toEqual({ kind: "literal", value: null });
  });

  it("rejects incomplete or chained expressions", () => {
    expect(() => parseExpr("a <")).toThrow("Unexpected end");
    expect(() => parseExpr("(a")).toThrow('Expected ")"');
    expect(() => parseExpr("a < b < c")).toThrow("Unexpected text");
    expect(() => parseExpr("a b")).toThrow(ExprError);
  });
});
