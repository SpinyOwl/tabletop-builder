// Claude Code PreToolUse hook (see .claude/settings.json): blocks a git commit
// or push by anyone but the owner, and any commit, push or GitHub write that
// names the generating tool. Exit code 2 blocks the command; stderr says why.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import {
  OWNER,
  classify,
  commitProblems,
  findAttribution,
  isOwner,
  referencedFiles,
} from "./attribution.mjs";

const git = (...args) => {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return ""; // not a repository or no such ref: nothing to check
  }
};

const readCommand = () => {
  try {
    return JSON.parse(readFileSync(0, "utf8")).tool_input?.command ?? "";
  } catch {
    return ""; // unreadable input: let the command through rather than block all shell use
  }
};

const textWithFiles = (command) =>
  [
    command,
    ...referencedFiles(command)
      .filter(existsSync)
      .map((f) => readFileSync(f, "utf8")),
  ].join("\n");

const identityProblems = () => {
  const identity = { name: git("config", "user.name"), email: git("config", "user.email") };
  if (isOwner(identity)) return [];
  return [
    `git identity is "${identity.name} <${identity.email}>"; run: git config user.name "${OWNER.name}" && git config user.email "${OWNER.email}"`,
  ];
};

const SEPARATOR = "\u001e";
const unpushedCommits = () => {
  const log = git(
    "log",
    "origin/main..HEAD",
    `--format=%H%x1f%an <%ae>%x1f%cn <%ce>%x1f%B${SEPARATOR}`,
  );
  return log
    .split(SEPARATOR)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash, author, committer, message] = entry.split("\u001f");
      return { hash, author, committer, message };
    });
};

const command = readCommand();
const { isCommit, isPush, isGitHubWrite } = classify(command);
const problems = [];
if (isCommit || isPush) problems.push(...identityProblems());
if (isCommit || isGitHubWrite) problems.push(...findAttribution(textWithFiles(command)));
if (isPush) problems.push(...commitProblems(unpushedCommits()));

if (problems.length > 0) {
  console.error(
    `Blocked by the attribution rule (CLAUDE.md, “Git and GitHub”):\n- ${problems.join("\n- ")}`,
  );
  process.exit(2);
}
