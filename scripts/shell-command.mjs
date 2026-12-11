// Reads a shell command the way the attribution guard needs it: which git and
// gh commands it runs, in which directory, with which message files and refs.
import { resolve } from "node:path";

const OPERATORS = ["&&", "||", ";", "|", "\n"];

/** Splits a command into segments of words, honouring quotes and `&& || ; |`. */
export function splitSegments(command) {
  const segments = [[]];
  let word = "";
  let quote = "";
  let hasWord = false;
  const endWord = () => {
    if (hasWord) segments.at(-1).push(word);
    word = "";
    hasWord = false;
  };
  for (let i = 0; i < command.length; i++) {
    const char = command[i];
    if (quote) {
      if (char === quote) quote = "";
      else if (char === "\\" && quote === '"' && i + 1 < command.length) word += command[++i];
      else word += char;
      continue;
    }
    const operator = OPERATORS.find((op) => command.startsWith(op, i));
    if (operator) {
      endWord();
      segments.push([]);
      i += operator.length - 1;
    } else if (char === "'" || char === '"') {
      quote = char;
      hasWord = true;
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word += char;
      hasWord = true;
    }
  }
  endWord();
  return segments.filter((words) => words.length > 0);
}

const FILE_FLAGS = ["-F", "--file", "--input", "--body-file", "--field"];

/** Files a command reads text from: `-F msg.txt`, `--file=x`, `-F body=@pr.md`, `--input x.json`. */
export function fileArguments(words) {
  const files = [];
  words.forEach((word, i) => {
    const [flag, inline] = word.startsWith("--") ? word.split(/=(.*)/s) : [word, undefined];
    if (!FILE_FLAGS.includes(flag)) return;
    const value = inline ?? words[i + 1];
    if (value === undefined || value === "-") return;
    if (value.includes("=@")) files.push(value.slice(value.indexOf("=@") + 2));
    else if (!value.includes("=")) files.push(value);
  });
  return files;
}

const GIT_OPTIONS_WITH_VALUE = ["-C", "-c", "--git-dir", "--work-tree", "--namespace"];

const gitSubcommand = (words) => {
  let gitDir;
  let i = 1;
  while (words[i]?.startsWith("-")) {
    if (words[i] === "-C") gitDir = words[i + 1];
    i += GIT_OPTIONS_WITH_VALUE.includes(words[i]) ? 2 : 1;
  }
  return { gitDir, subcommand: words[i], args: words.slice(i + 1) };
};

/** Source refs a `git push` sends; HEAD when none is named. */
export function pushedRefs(args) {
  if (args.includes("--all") || args.includes("--mirror")) return ["--branches"];
  const refspecs = args.filter((arg) => !arg.startsWith("-")).slice(1);
  const sources = refspecs.map((spec) => spec.replace(/^\+/, "").split(":")[0]).filter(Boolean);
  return refspecs.length === 0 ? ["HEAD"] : sources;
}

const READ_METHOD = /^(-X|--method)=?(GET|HEAD)?$/i;
const isApiWrite = (args) => {
  const method = args.findIndex((arg) => /^(-X|--method)/.test(arg));
  if (method >= 0) {
    const value = READ_METHOD.exec(args[method])?.[2] ?? args[method + 1] ?? "";
    return !/^(GET|HEAD)$/i.test(value);
  }
  return args.some((arg) => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(arg));
};

const GH_WRITE_COMMANDS = ["create", "edit", "comment", "review"];

/** The guarded action one segment performs, or null. */
export function classifySegment(words) {
  if (words[0] === "git") {
    const { gitDir, subcommand, args } = gitSubcommand(words);
    if (subcommand === "commit") return { kind: "commit", gitDir, files: fileArguments(args) };
    if (subcommand === "push") return { kind: "push", gitDir, refs: pushedRefs(args) };
    return null;
  }
  if (words[0] !== "gh") return null;
  const [, group, verb] = words;
  const isWrite =
    group === "api"
      ? isApiWrite(words.slice(2))
      : ["pr", "issue", "release"].includes(group) && GH_WRITE_COMMANDS.includes(verb);
  return isWrite ? { kind: "github-write", files: fileArguments(words.slice(2)) } : null;
}

/** Guarded actions of a whole command, each with the directory it runs in (follows `cd`, `git -C`). */
export function guardedActions(command, baseDir) {
  let dir = baseDir;
  const actions = [];
  for (const words of splitSegments(command)) {
    if (words[0] === "cd" && words[1]) {
      dir = resolve(dir, words[1]);
      continue;
    }
    const action = classifySegment(words);
    if (action) actions.push({ ...action, dir: action.gitDir ? resolve(dir, action.gitDir) : dir });
  }
  return actions;
}
