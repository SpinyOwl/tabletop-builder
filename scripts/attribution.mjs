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

/** Labels of every attribution found in the text. */
export function findAttribution(text) {
  return FORBIDDEN.filter(({ pattern }) => pattern.test(text)).map(({ label }) => label);
}

/** True when the git identity is the project owner. */
export function isOwner(identity) {
  return identity.name === OWNER.name && identity.email === OWNER.email;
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
