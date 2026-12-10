import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Binding } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { ProjectStoreContext } from "../state/context";
import { createProjectStore } from "../state/projectStore";
import { ConditionBuilder } from "./ConditionBuilder";

afterEach(cleanup);

type Filter = Extract<Binding, { kind: "when" | "expr" }>;
const fields = [
  { name: "Cost", numeric: true },
  { name: "School", numeric: false },
];

function setup(value: Filter | undefined) {
  const onChange = vi.fn<(next: Filter | undefined) => void>();
  render(
    <ProjectStoreContext value={createProjectStore(createMemoryPlatform())}>
      <I18nProvider>
        <ConditionBuilder value={value} fields={fields} onChange={onChange} />
      </I18nProvider>
    </ProjectStoreContext>,
  );
  return onChange;
}

describe("condition builder", () => {
  it("adds a row for the first field", () => {
    const onChange = setup(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Условие" }));
    expect(onChange).toHaveBeenCalledWith({
      kind: "when",
      combine: "and",
      conditions: [{ field: "Cost", op: "eq" }],
    });
  });

  it("types numbers for numeric fields and drops the value of unary operators", () => {
    const onChange = setup({
      kind: "when",
      combine: "and",
      conditions: [{ field: "Cost", op: "gt", value: 1 }],
    });
    fireEvent.change(screen.getByLabelText("Значение"), { target: { value: "3" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ conditions: [{ field: "Cost", op: "gt", value: 3 }] }),
    );
    fireEvent.change(screen.getByLabelText("Сравнение"), { target: { value: "empty" } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ conditions: [{ field: "Cost", op: "empty" }] }),
    );
  });

  it("joins rows with AND or OR and clears when the last row goes", () => {
    const onChange = setup({
      kind: "when",
      combine: "and",
      conditions: [
        { field: "Cost", op: "gt", value: 1 },
        { field: "School", op: "notEmpty" },
      ],
    });
    fireEvent.click(screen.getByRole("button", { name: "Любое (ИЛИ)" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ combine: "or" }));
    cleanup();
    const single = setup({
      kind: "when",
      combine: "and",
      conditions: [{ field: "Cost", op: "empty" }],
    });
    fireEvent.click(screen.getByTitle("Убрать условие"));
    expect(single).toHaveBeenLastCalledWith(undefined);
  });

  it("turns rows into an expression and reports its errors", () => {
    const onChange = setup({
      kind: "when",
      combine: "or",
      conditions: [{ field: "School", op: "eq", value: "fire" }],
    });
    fireEvent.click(screen.getByRole("button", { name: "Выражение" }));
    expect(onChange).toHaveBeenLastCalledWith({ kind: "expr", expr: 'School == "fire"' });
    cleanup();
    setup({ kind: "expr", expr: "Cost >" });
    expect(screen.getByLabelText("Выражение")).toBeTruthy();
    expect(document.querySelector(".dialog-error")).toBeTruthy();
  });
});
