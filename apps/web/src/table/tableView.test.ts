import { describe, expect, it } from "vitest";
import type { Column, Row } from "@ttb/core";
import { activeFilters, parseView, viewRows } from "./tableView";

const columns: Column[] = [
  { id: "name", name: "Name", type: "text", translatable: false },
  { id: "cost", name: "Cost", type: "number", translatable: false },
];
const row = (id: string, name: string, cost?: number): Row => ({
  id,
  cells: cost === undefined ? { name } : { name, cost },
});
const rows = [
  row("a", "Fireball", 3),
  row("b", "Heal", 10),
  row("c", "Ice wall"),
  row("d", "Haste", 2),
];
const req = { locale: "en", fallback: "en" };
const ids = (list: readonly Row[]) => list.map((r) => r.id);

describe("table view", () => {
  it("keeps the data order without sort or filters", () => {
    expect(viewRows(rows, columns, req, parseView(null))).toBe(rows);
  });

  it("sorts numbers by value with empty cells last, both ways", () => {
    const up = { sort: { column: "cost", descending: false }, filters: {} };
    expect(ids(viewRows(rows, columns, req, up))).toEqual(["d", "a", "b", "c"]);
    const down = { ...up, sort: { column: "cost", descending: true } };
    expect(ids(viewRows(rows, columns, req, down))).toEqual(["c", "b", "a", "d"]);
  });

  it("keeps rows whose cell contains the filter text, ignoring case", () => {
    const view = { sort: null, filters: { name: "ha" } };
    expect(ids(viewRows(rows, columns, req, view))).toEqual(["d"]);
  });

  it("ignores sort and filters of deleted columns", () => {
    const view = { sort: { column: "gone", descending: false }, filters: { gone: "x" } };
    expect(viewRows(rows, columns, req, view)).toEqual(rows);
    expect(activeFilters(view, columns)).toBe(0);
  });

  it("drops broken stored views", () => {
    expect(parseView("{")).toEqual({ sort: null, filters: {} });
    expect(parseView('{"sort":{"column":1},"filters":{"a":"","b":"x","c":2}}')).toEqual({
      sort: null,
      filters: { b: "x" },
    });
  });
});
