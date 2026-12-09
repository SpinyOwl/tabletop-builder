import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { ProjectStoreContext } from "../state/context";
import { createProjectStore } from "../state/projectStore";
import { CheckField, ColorField, NumberField, Section, SelectField, TextField } from "./fields";

afterEach(cleanup);

function renderWithStore(ui: ReactNode) {
  const store = createProjectStore(createMemoryPlatform());
  store.getState().open(createProject("Fields"));
  const begin = vi.spyOn(store.getState(), "begin");
  const commit = vi.spyOn(store.getState(), "commit");
  render(
    <I18nProvider>
      <ProjectStoreContext value={store}>{ui}</ProjectStoreContext>
    </I18nProvider>,
  );
  return { begin, commit };
}

describe("inspector fields", () => {
  it("keeps a partial number while typing and groups the edit", () => {
    const onChange = vi.fn();
    const { begin, commit } = renderWithStore(
      <NumberField label="X" value={1.23456} unit="mm" onChange={onChange} />,
    );
    const input = screen.getByLabelText("X") as HTMLInputElement;
    expect(input.value).toBe("1.235");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "-" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "4.5" } });
    expect(onChange).toHaveBeenCalledWith(4.5);
    fireEvent.blur(input);
    expect(begin).toHaveBeenCalledOnce();
    expect(commit).toHaveBeenCalledOnce();
    expect(screen.getByText("мм")).toBeTruthy();
  });

  it("edits text in a single line or a textarea", () => {
    const onChange = vi.fn();
    renderWithStore(
      <Section title="Text">
        <TextField label="Name" value="a" onChange={onChange} />
        <TextField label="Body" value="b" multiline onChange={onChange} />
      </Section>,
    );
    expect(screen.getByRole("heading", { name: "Text" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "c" } });
    fireEvent.change(screen.getByLabelText("Body"), { target: { value: "d" } });
    expect(onChange.mock.calls).toEqual([["c"], ["d"]]);
  });

  it("edits a colour by picker or text and clears it", () => {
    const onChange = vi.fn();
    renderWithStore(<ColorField label="Fill" value="red" onChange={onChange} />);
    expect((screen.getByLabelText("Fill") as HTMLInputElement).value).toBe("#000000");
    fireEvent.change(screen.getByDisplayValue("red"), { target: { value: " " } });
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    fireEvent.click(screen.getByTitle("Убрать цвет"));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("shows a missing colour as an explicit none", () => {
    renderWithStore(<ColorField label="Stroke" value={undefined} onChange={vi.fn()} />);
    expect(screen.getByPlaceholderText("нет")).toBeTruthy();
    expect(screen.queryByTitle("Убрать цвет")).toBeNull();
  });

  it("scrubs a compact number by dragging its inside label as one edit", () => {
    const onChange = vi.fn();
    const { begin, commit } = renderWithStore(
      <NumberField label="Rotation" short="∠" value={10} step={1} max={12} onChange={onChange} />,
    );
    const lab = screen.getByText("∠");
    lab.setPointerCapture = vi.fn();
    fireEvent.pointerDown(lab, { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(lab, { clientX: 102 });
    fireEvent.pointerMove(lab, { clientX: 120 });
    fireEvent.pointerUp(lab);
    expect(onChange.mock.calls).toEqual([[11], [12]]);
    expect(begin).toHaveBeenCalledOnce();
    expect(commit).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Rotation")).toBeTruthy();
  });

  it("collapses a section to its summary", () => {
    renderWithStore(
      <Section title="Export" summary="print" defaultOpen={false}>
        <span>body</span>
      </Section>,
    );
    expect(screen.queryByText("body")).toBeNull();
    expect(screen.getByText("print")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(screen.getByText("body")).toBeTruthy();
    expect(screen.queryByText("print")).toBeNull();
  });

  it("selects options and toggles checks", () => {
    const onSelect = vi.fn();
    const onCheck = vi.fn();
    render(
      <>
        <SelectField
          label="Align"
          value="a"
          options={[
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ]}
          onChange={onSelect}
        />
        <CheckField label="Lock" checked={false} onChange={onCheck} />
      </>,
    );
    fireEvent.change(screen.getByLabelText("Align"), { target: { value: "b" } });
    fireEvent.click(screen.getByLabelText("Lock"));
    expect(onSelect).toHaveBeenCalledWith("b");
    expect(onCheck).toHaveBeenCalledWith(true);
  });
});
