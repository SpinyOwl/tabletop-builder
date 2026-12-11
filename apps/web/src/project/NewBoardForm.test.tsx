import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { NewBoardForm } from "./NewBoardForm";

afterEach(cleanup);

const renderForm = () => {
  const onCreate = vi.fn();
  render(
    <I18nProvider>
      <NewBoardForm onCreate={onCreate} onCancel={vi.fn()} />
    </I18nProvider>,
  );
  return onCreate;
};

describe("new board form", () => {
  it("creates an 18″ hex map by default and tells how many A4 sheets it takes", () => {
    const onCreate = renderForm();
    expect(screen.getByText("Листов A4 для печати: 6")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Создать поле" }));
    expect(onCreate).toHaveBeenCalledWith({
      kind: "hexMap",
      name: "Гекс-карта",
      width: 457,
      height: 457,
    });
  });

  it("picks a kind and a custom size", () => {
    const onCreate = renderForm();
    fireEvent.click(screen.getByRole("radio", { name: /Поле с дорожкой/ }));
    fireEvent.change(screen.getByLabelText("Размер"), { target: { value: "custom" } });
    fireEvent.change(screen.getByLabelText("Ширина, мм"), { target: { value: "600" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать поле" }));
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "scoreTrack", width: 600, height: 457 }),
    );
  });
});
