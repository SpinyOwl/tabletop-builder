// Claude Code PreToolUse hook (see .claude/settings.json): blocks a git commit
// or push by anyone but the owner, and any commit, push or GitHub write that
// names the generating tool. Exit code 2 blocks the command; stderr says why.
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { OWNER, commitProblems, findAttribution, isOwner } from "./attribution.mjs";
import { guardedActions } from "./shell-command.mjs";

const BLOCK = 2;

const git = (dir, ...args) => {
  try {
    return execFileSync("git", ["-C", dir, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return ""; // not a repository or no such ref: nothing to check there
  }
};

const isFile = (path) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false; // a missing file makes the command itself fail
  }
};

const textWithFiles = (command, action) => {
  const paths = action.files.map((file) => resolve(action.dir, file)).filter(isFile);
  return [command, ...paths.map((path) => readFileSync(path, "utf8"))].join("\n");
};

const identityProblems = (dir) => {
  const identity = {
    name: git(dir, "config", "user.name"),
    email: git(dir, "config", "user.email"),
  };
  if (isOwner(identity)) return [];
  return [
    `git identity in ${dir} is "${identity.name} <${identity.email}>"; run: git config user.name "${OWNER.name}" && git config user.email "${OWNER.email}"`,
  ];
};

const RECORD = "\u001e";
const FIELD = "\u001f";
/** Commits the push would send: reachable from the pushed refs, on no remote branch yet. */
const unpushedCommits = (dir, refs) =>
  git(
    dir,
    "log",
    ...refs,
    "--not",
    "--remotes",
    `--format=%H${FIELD}%an <%ae>${FIELD}%cn <%ce>${FIELD}%B${RECORD}`,
  )
    .split(RECORD)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash, author, committer, message] = entry.split(FIELD);
      return { hash, author, committer, message };
    });

const problemsOf = (command, action) => {
  switch (action.kind) {
    case "commit":
      return [...identityProblems(action.dir), ...findAttribution(textWithFiles(command, action))];
    case "push":
      return [
        ...identityProblems(action.dir),
        ...commitProblems(unpushedCommits(action.dir, action.refs)),
      ];
    default:
      return findAttribution(textWithFiles(command, action));
  }
};

const block = (lines) => {
  console.error(
    `Blocked by the attribution rule (CLAUDE.md, “Git and GitHub”):\n- ${lines.join("\n- ")}`,
  );
  process.exit(BLOCK);
};

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // not a tool call we understand: let it through rather than block all shell use
}
const command = input.tool_input?.command ?? "";
try {
  const problems = guardedActions(command, input.cwd ?? process.cwd()).flatMap((action) =>
    problemsOf(command, action),
  );
  if (problems.length > 0) block(problems);
} catch (error) {
  block([`the guard itself failed (${error.message}); check this command by hand`]);
}
