import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { addPly, createGroup, createNode, createTemplate } from "@ttb/core";
import { createContext } from "@ttb/render-svg";
import { I18nProvider } from "../i18n/I18nProvider";
import { Ply3DDialog } from "./Ply3DDialog";

afterEach(cleanup);

function open() {
  const t = createTemplate("card", {
    name: "Spell",
    face: createGroup([createNode({ type: "rect", w: 10, h: 10, style: { fill: "#f00" } })]),
  });
  addPly(t, { name: "Top" });
  render(
    <I18nProvider>
      <Ply3DDialog template={t} ctx={createContext()} onClose={() => undefined} />
    </I18nProvider>,
  );
}

describe("layers in 3D", () => {
  it("draws one sheet per layer and pulls them apart with «Разнос»", () => {
    open();
    expect(screen.getByRole("dialog", { name: "Spell в 3D" })).toBeTruthy();
    const sheets = document.querySelectorAll<HTMLElement>(".ply3d-sheet");
    expect(sheets).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Разнос"), { target: { value: "0" } });
    expect(sheets[1]!.style.transform).toBe("translateZ(3.6px)");
  });

  it("turns with the arrow keys and resets", () => {
    open();
    const view = screen.getByRole("img", { name: "Слои в 3D" });
    const stack = view.querySelector<HTMLElement>(".ply3d-stack")!;
    fireEvent.keyDown(view, { key: "ArrowRight" });
    expect(stack.style.transform).toBe("rotateX(55deg) rotateZ(-20deg)");
    fireEvent.click(screen.getByRole("button", { name: "Сбросить наклон" }));
    expect(stack.style.transform).toBe("rotateX(55deg) rotateZ(-25deg)");
  });
});
