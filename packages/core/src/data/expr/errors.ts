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

/**
 * filtrex reports a syntax error as "<kind> on line 1…", the source line,
 * a "----^" caret line and, for parse errors, what it expected.
 */
export function fromSyntaxError(error: Error): ExprError {
  const [summary = "", , caret = "", expected] = error.message.split("\n");
  const position = Math.max(0, caret.indexOf("^"));
  return new ExprError((expected ?? summary).trim(), position);
}
