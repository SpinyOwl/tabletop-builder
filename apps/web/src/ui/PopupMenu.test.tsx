import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PopupMenu } from "./PopupMenu";

afterEach(cleanup);

function openMenu() {
  const copy = vi.fn();
  const onClose = vi.fn();
  const items = [
    { label: "Open", run: vi.fn(), hint: "Enter" },
    { label: "Copy", run: copy },
    { label: "Delete", run: vi.fn(), danger: true, separated: true },
  ];
  render(<PopupMenu at={{ x: 10, y: 20 }} label="Card" items={items} onClose={onClose} />);
  return { copy, onClose, menu: screen.getByRole("menu", { name: "Card" }) };
}

describe("PopupMenu", () => {
  it("stands at the point, focuses the first entry and shows hints", () => {
    const { menu } = openMenu();
    expect(menu.style.left).toBe("10px");
    expect(menu.style.top).toBe("20px");
    expect(document.activeElement?.textContent).toBe("OpenEnter");
    expect(screen.getAllByRole("separator")).toHaveLength(1);
  });

  it("moves with the arrow keys, wrapping around", () => {
    const { menu } = openMenu();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement?.textContent).toBe("Delete");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement?.textContent).toBe("OpenEnter");
  });

  it("closes, then runs the picked entry", () => {
    const { copy, onClose } = openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }));
    expect(onClose).toHaveBeenCalled();
    expect(copy).toHaveBeenCalled();
  });

  it("closes on Escape and on a click outside", () => {
    const { onClose } = openMenu();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows an on/off entry as a checkbox with a tick when on", () => {
    const items = [
      { label: "Grid", run: vi.fn(), checked: true },
      { label: "Rulers", run: vi.fn(), checked: false },
    ];
    render(<PopupMenu at={{ x: 0, y: 0 }} label="View" items={items} onClose={vi.fn()} />);
    const grid = screen.getByRole("menuitemcheckbox", { name: "Grid" });
    expect(grid.getAttribute("aria-checked")).toBe("true");
    expect(grid.querySelector(".menu-check")).toBeTruthy();
    const rulers = screen.getByRole("menuitemcheckbox", { name: "Rulers" });
    expect(rulers.getAttribute("aria-checked")).toBe("false");
    expect(rulers.querySelector(".menu-check")).toBeNull();
    expect(document.activeElement).toBe(grid);
  });
});
