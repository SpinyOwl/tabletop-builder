import { afterEach, describe, expect, it } from "vitest";
import { localRecentFolders } from "./recentFolders";

afterEach(() => localStorage.clear());

const folder = (id: string) => ({ id, name: id.split("/").pop()! });

describe("recent folders", () => {
  it("lists the last opened folder first, once", () => {
    let tick = 0;
    const recent = localRecentFolders(localStorage, () => `t${++tick}`);
    recent.touch({ folder: folder("/g/duel"), projectId: "p1", name: "Duel" });
    recent.touch({ folder: folder("/g/market"), projectId: "p2", name: "Market" });
    recent.touch({ folder: folder("/g/duel"), projectId: "p1", name: "Duel of mages" });
    expect(recent.list()).toEqual([
      { folder: folder("/g/duel"), projectId: "p1", name: "Duel of mages", openedAt: "t3" },
      { folder: folder("/g/market"), projectId: "p2", name: "Market", openedAt: "t2" },
    ]);
  });

  it("removes a folder and keeps at most twelve", () => {
    const recent = localRecentFolders();
    for (let i = 0; i < 14; i++) {
      recent.touch({ folder: folder(`/g/${i}`), projectId: `p${i}`, name: `${i}` });
    }
    expect(recent.list()).toHaveLength(12);
    recent.remove("/g/13");
    expect(recent.list()[0]?.name).toBe("12");
  });
});
