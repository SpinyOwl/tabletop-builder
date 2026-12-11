import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { Toast } from "../ui/Toast";
import { NewProjectDialog } from "./NewProjectDialog";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderDialog(taken: string[] = []) {
  const onCreate = vi.fn();
  const onClose = vi.fn();
  render(
    <I18nProvider>
      <NewProjectDialog initialPreset="deck" taken={taken} onCreate={onCreate} onClose={onClose} />
    </I18nProvider>,
  );
  return { onCreate, onClose };
}

describe("new project dialog", () => {
  it("creates a project with the chosen name and preset", () => {
    const { onCreate } = renderDialog();
    expect(document.activeElement).toBe(screen.getByLabelText("Название"));
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Heroes" } });
    fireEvent.click(screen.getByRole("radio", { name: /Карта персонажа/ }));
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));
    expect(onCreate).toHaveBeenCalledWith("Heroes", "character");
  });

  it("names the project after the preset, numbered past the taken names", () => {
    const { onCreate } = renderDialog(["Колода", "Колода 2"]);
    expect(screen.getByLabelText<HTMLInputElement>("Название").value).toBe("Колода 3");
    fireEvent.click(screen.getByRole("radio", { name: /Поле/ }));
    expect(screen.getByLabelText<HTMLInputElement>("Название").value).toBe("Поле");
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));
    expect(onCreate).toHaveBeenCalledWith("Поле", "board");
  });

  it("closes on Escape, Cancel and a click on the backdrop", () => {
    const { onClose } = renderDialog();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    fireEvent.mouseDown(screen.getByRole("dialog").parentElement!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe("toast", () => {
  it("disappears after a few seconds", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Toast message="Saved" onDone={onDone} />);
    expect(screen.getByRole("status").textContent).toBe("Saved");
    act(() => vi.advanceTimersByTime(4000));
    expect(onDone).toHaveBeenCalled();
  });
});
