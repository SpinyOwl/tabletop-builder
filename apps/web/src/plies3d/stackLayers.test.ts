import { describe, expect, it } from "vitest";
import { addPly, createTemplate, plyStack, updatePly } from "@ttb/core";
import { DEPTH_PX_PER_MM, sheetLift, stackSheets } from "./stackLayers";

describe("3D stack sheets", () => {
  it("make an unlayered card one paper sheet", () => {
    const t = createTemplate("card");
    expect(stackSheets(t)).toEqual([{ key: "face", name: "card", top: 0.3, thickness: 0.3 }]);
  });

  it("stack layers bottom first, each lifted by the thickness under it and pulled apart", () => {
    const t = createTemplate("card");
    addPly(t, { name: "Top" });
    updatePly(t, plyStack(t)[0]!.ply.id, { material: "board" });
    const sheets = stackSheets(t);
    expect(sheets.map((s) => [s.name, s.top])).toEqual([
      ["Base", 1.5],
      ["Top", 1.8],
    ]);
    expect(sheetLift(sheets[1]!, 1, 20)).toBeCloseTo(1.8 * DEPTH_PX_PER_MM + 20);
  });
});
