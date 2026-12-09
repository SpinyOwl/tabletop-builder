import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { stubLayoutApis } from "../test/layout";
import { Sidebar } from "./Sidebar";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderSidebar(side: "left" | "right" = "left") {
  render(
    <I18nProvider>
      <Sidebar id="test" side={side} label="Panel">
        <p>content</p>
      </Sidebar>
    </I18nProvider>,
  );
  const handle = screen.getByRole("separator", { name: "Ширина панели" });
  return { handle, width: () => Number(handle.getAttribute("aria-valuenow")) };
}

describe("sidebar", () => {
  it("shows its content at the default width", () => {
    const { width } = renderSidebar();
    expect(screen.getByRole("complementary", { name: "Panel" }).textContent).toBe("content");
    expect(width()).toBe(260);
  });

  it("resizes with arrow keys and remembers the width", () => {
    const { handle, width } = renderSidebar();
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(width()).toBe(276);
    cleanup();
    expect(renderSidebar().width()).toBe(276);
  });

  it("grows a right panel when its edge moves left", () => {
    const { handle, width } = renderSidebar("right");
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(width()).toBe(276);
  });

  it("follows a drag of its edge within limits", () => {
    const { handle, width } = renderSidebar();
    fireEvent.pointerDown(handle, { clientX: 260, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 2000, pointerId: 1 });
    expect(width()).toBe(480);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 0, pointerId: 1 });
    expect(width()).toBe(480);
  });

  it("ignores a stored width out of range", () => {
    localStorage.setItem("ttb:layout.sidebar.test", "9999");
    expect(renderSidebar().width()).toBe(480);
  });
});
