import { describe, expect, it } from "vitest";
import {
  classifySegment,
  fileArguments,
  guardedActions,
  pushedRefs,
  splitSegments,
} from "./shell-command.mjs";

const kind = (command) => classifySegment(splitSegments(command)[0])?.kind ?? null;

describe("splitSegments", () => {
  it("splits on operators outside quotes and keeps quoted words whole", () => {
    expect(splitSegments(`cd "/tmp/a b" && git commit -m 'x && y'; ls | wc`)).toEqual([
      ["cd", "/tmp/a b"],
      ["git", "commit", "-m", "x && y"],
      ["ls"],
      ["wc"],
    ]);
  });
});

describe("classifySegment", () => {
  it("finds commits and pushes by subcommand, after git options", () => {
    expect(kind('git commit -m "x"')).toBe("commit");
    expect(kind("git -C repo -c a=b push -u origin feat/x")).toBe("push");
  });
  it("ignores git commands that only mention the words", () => {
    for (const command of [
      "git stash push",
      "git checkout fix/commit-guard",
      "git log --grep commit",
      "git commit-graph write",
    ]) {
      expect(kind(command), command).toBeNull();
    }
  });
  it("finds GitHub writes, not reads", () => {
    expect(kind("gh api repos/o/r/pulls -f title=x -F body=@pr.md")).toBe("github-write");
    expect(kind("gh api -XPATCH repos/o/r/pulls/1 --input b.json")).toBe("github-write");
    expect(kind('gh pr create --body "x"')).toBe("github-write");
    expect(kind("gh issue comment 3 --body-file c.md")).toBe("github-write");
    expect(kind("gh api repos/o/r/pulls/1 --jq .body")).toBeNull();
    expect(kind("gh api -X GET search/code -f q=x")).toBeNull();
    expect(kind("gh pr view 1")).toBeNull();
  });
});

describe("fileArguments", () => {
  it("lists message and body files in every spelling", () => {
    expect(fileArguments(["-F", "/tmp/msg.txt"])).toEqual(["/tmp/msg.txt"]);
    expect(fileArguments(["--file=/tmp/msg.txt"])).toEqual(["/tmp/msg.txt"]);
    expect(fileArguments(["-F", "body=@pr.md", "--input", "data.json"])).toEqual([
      "pr.md",
      "data.json",
    ]);
    expect(fileArguments(["--body-file", "c.md"])).toEqual(["c.md"]);
    expect(fileArguments(["-F", "draft=true", "-F", "-"])).toEqual([]);
  });
});

describe("pushedRefs", () => {
  it("returns the source of each refspec, HEAD when none", () => {
    expect(pushedRefs(["-u", "origin"])).toEqual(["HEAD"]);
    expect(pushedRefs(["origin", "HEAD:docs/pr-evidence", "+feat/a", "feat/b"])).toEqual([
      "HEAD",
      "feat/a",
      "feat/b",
    ]);
    expect(pushedRefs(["--all", "origin"])).toEqual(["--branches"]);
  });
});

describe("guardedActions", () => {
  it("runs each action in the directory set by cd or git -C", () => {
    const actions = guardedActions(
      "cd /tmp/evidence && git commit -F msg.txt && git -C ../repo push origin feat/a",
      "/home/user",
    );
    expect(actions).toEqual([
      { kind: "commit", gitDir: undefined, files: ["msg.txt"], dir: "/tmp/evidence" },
      { kind: "push", gitDir: "../repo", refs: ["feat/a"], dir: "/tmp/repo" },
    ]);
  });
});
