// Project rule: the owner is the only author, and no generating tool is named
// anywhere (commits, pull requests, comments). Pure checks used by the
// attribution guard hook (scripts/attribution-guard.mjs).

export const OWNER = { name: "SpinyOwl", email: "6692636+SpinyOwl@users.noreply.github.com" };

const FORBIDDEN = [
  { label: "Co-Authored-By trailer", pattern: /co-authored-by:/i },
  { label: "“Generated with/by Claude Code” line", pattern: /generated (with|by) \[?claude code/i },
  { label: "Claude-Session trailer", pattern: /claude-session:/i },
  { label: "Claude session link", pattern: /claude\.ai\/code\/session_/i },
];

const GIT_COMMIT = /\bgit\b[^|;&]*\bcommit\b/;
const GIT_PUSH = /\bgit\b[^|;&]*\bpush\b/;
const GH_API_WRITE = /\bgh\s+api\b[^|;&]*(\s-(f|F|X)\s|--field|--raw-field|--input|--method)/;
const FILE_ARGUMENT =
  /=@([^\s'"]+)|--input\s+([^\s'"]+)|(?:^|\s)(?:-F|--file)\s+([^\s'"=-][^\s'"=]*)(?=\s|$)/g;

/** Labels of every attribution found in the text. */
export function findAttribution(text) {
  return FORBIDDEN.filter(({ pattern }) => pattern.test(text)).map(({ label }) => label);
}

/** True when the git identity is the project owner. */
export function isOwner(identity) {
  return identity.name === OWNER.name && identity.email === OWNER.email;
}

/** Which guarded actions a shell command performs. */
export function classify(command) {
  return {
    isCommit: GIT_COMMIT.test(command),
    isPush: GIT_PUSH.test(command),
    isGitHubWrite: GH_API_WRITE.test(command),
  };
}

/** Files a command reads its message or body from (`-F msg.txt`, `body=@pr.md`, `--input x.json`). */
export function referencedFiles(command) {
  return [...command.matchAll(FILE_ARGUMENT)].map((match) => match[1] ?? match[2] ?? match[3]);
}

/**
 * Problems with commits about to be pushed.
 * @param commits {{ hash: string, author: string, committer: string, message: string }[]}
 *   author and committer as "name <email>"
 */
export function commitProblems(commits) {
  const owner = `${OWNER.name} <${OWNER.email}>`;
  return commits.flatMap((c) => {
    const short = c.hash.slice(0, 8);
    const problems = findAttribution(c.message).map((label) => `${short}: ${label}`);
    if (c.author !== owner) problems.push(`${short}: author is ${c.author}`);
    if (c.committer !== owner) problems.push(`${short}: committer is ${c.committer}`);
    return problems;
  });
}
