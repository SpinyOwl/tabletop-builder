import { fireEvent, screen, within } from "@testing-library/react";

/** Clicks a tool or a ready-made element by its name on the editor's tool bar. */
export function insertFromToolbar(name: string): void {
  const bar = screen.getByRole("toolbar", { name: "Инструменты" });
  fireEvent.click(within(bar).getByRole("button", { name }));
}
