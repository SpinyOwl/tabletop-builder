import { describe, expect, it } from "vitest";
import { KeywordSchema } from "../model/data";
import { findKeyword, keywordLabel, keywordNames } from "./keywords";

const volley = KeywordSchema.parse({ name: "Залп", names: { en: "Volley", de: "" } });
const root = KeywordSchema.parse({ name: "Корни", names: { en: "Root" } });
const project = { keywords: [volley, root] };

describe("keywords in several languages", () => {
  it("lists the own name first, then the names in other languages", () => {
    expect(keywordNames(volley)).toEqual(["Залп", "Volley"]);
  });

  it("finds a keyword by its name in any language", () => {
    expect(findKeyword(project, "Volley")).toBe(volley);
    expect(findKeyword(project, "Корни")).toBe(root);
    expect(findKeyword(project, "Haste")).toBeUndefined();
  });

  it("shows the name in the asked language, else its own name", () => {
    expect(keywordLabel(volley, "en")).toBe("Volley");
    expect(keywordLabel(volley, "de")).toBe("Залп");
    expect(keywordLabel(volley, undefined)).toBe("Залп");
  });
});
