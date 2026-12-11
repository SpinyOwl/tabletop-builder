import { fireEvent, screen, within } from "@testing-library/react";

/** Clicks a ready-made element's button on the editor's tool bar. */
export function insertFromToolbar(name: string): void {
  const bar = screen.getByRole("toolbar", { name: "Инструменты" }).parentElement!;
  fireEvent.click(within(bar).getByRole("button", { name }));
}
