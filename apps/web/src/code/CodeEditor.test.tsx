import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CodeEditor } from "./CodeEditor";

afterEach(cleanup);

describe("code editor", () => {
  it("selects the revealed stretch and focuses", () => {
    const props = { language: "html", value: "<div>\n  <p>x</p>\n</div>", label: "Code" } as const;
    const view = render(<CodeEditor {...props} catalog={[]} onChange={() => undefined} />);
    view.rerender(
      <CodeEditor
        {...props}
        catalog={[]}
        onChange={() => undefined}
        reveal={{ start: 8, end: 11 }}
      />,
    );
    const area = screen.getByLabelText<HTMLTextAreaElement>("Code");
    expect(document.activeElement).toBe(area);
    expect([area.selectionStart, area.selectionEnd]).toEqual([8, 11]);
  });
});
