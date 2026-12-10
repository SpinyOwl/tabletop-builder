import { describe, expect, it } from "vitest";
import { h } from "./el";
import { renderIssues } from "./issues";

describe("renderIssues", () => {
  it("finds overflow and missing images under their nodes, once each", () => {
    const svg = h(
      "svg",
      {},
      h(
        "g",
        { "data-node-id": "title" },
        h("rect", { "data-overflow": "true" }),
        h("text", {}, "x"),
      ),
      h("g", { "data-node-id": "art" }, h("rect", { "data-missing": "image" })),
      h("g", { "data-node-id": "art" }, h("rect", { "data-missing": "image" })),
      h("g", { "data-node-id": "fine" }, h("rect", { "data-overflow": undefined })),
    );
    expect(renderIssues(svg)).toEqual([
      { kind: "overflow", node: "title" },
      { kind: "missingImage", node: "art" },
    ]);
  });
});
