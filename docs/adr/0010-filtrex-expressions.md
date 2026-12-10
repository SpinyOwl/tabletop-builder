# 0010. Expressions use the filtrex library

- Status: Accepted
- Date: 2026-12-10

## Context

Bindings (`expr`) and the advanced deck filter need a small, safe expression language over card fields. Stage 3 first shipped a hand-written parser. The stage 3 plan asked whether to keep our own parser or use a library; the answer was a library (filtrex or expr-eval).

## Decision

Use [filtrex](https://github.com/cshaa/filtrex) 3.x in `@ttb/core` (`packages/core/src/data/expr/compile.ts`). It compiles an expression to a function that only sees the fields, functions and operators we give it. Our operators replace its defaults so numbers stored as text (`"4,5"`) still compare and add as numbers; `contains()` and `empty()` are our functions.

expr-eval was not chosen: it has unpatched remote code execution advisories ([CVE-2025-12735](https://nvd.nist.gov/vuln/detail/CVE-2025-12735), [CVE-2025-13204](https://nvd.nist.gov/vuln/detail/CVE-2025-13204)) and no release since 2022.

## Consequences

- Syntax is filtrex's: `'Quoted name'` for names with spaces or Cyrillic, `and`/`or`/`not` (booleans only), `mod`, `in (…)`, `~=` regex, `if … then … else`.
- filtrex builds functions with `new Function`, so a Content Security Policy must allow `'unsafe-eval'` (none is set today, web or Tauri).
- Compiled expressions are cached by text.
