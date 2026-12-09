import { fireEvent, screen, within } from "@testing-library/react";

/** Opens the tool bar's Insert menu and picks an item by its name. */
export function insertFromToolbar(name: string): void {
  const bar = screen.getByRole("toolbar", { name: "Инструменты" }).parentElement!;
  fireEvent.click(within(bar).getByRole("button", { name: /Вставить/ }));
  fireEvent.click(screen.getByRole("menuitem", { name }));
}
