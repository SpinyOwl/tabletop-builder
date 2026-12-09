import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { ProjectStoreContext } from "../state/context";
import { createProjectStore } from "../state/projectStore";
import { CheckField, ColorField, NumberField, Section, SelectField, TextField } from "./fields";

afterEach(cleanup);

function renderWithStore(ui: ReactNode) {
  const store = createProjectStore(createMemoryPlatform());
  store.getState().open(createProject("Fields"));
  const begin = vi.spyOn(store.getState(), "begin");
  const commit = vi.spyOn(store.getState(), "commit");
  render(<ProjectStoreContext value={store}>{ui}</ProjectStoreContext>);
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
    expect(screen.getByText("mm")).toBeTruthy();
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
