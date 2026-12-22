import { baseName } from "../../../common/format";
import { commandWords } from "./shell-prefix";

type Heredoc = { delimiter: string; owner: string[] };

type HeredocBody = { owner: string[]; text: string };

type Scan = { commands: string[][]; end: number };

const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ash", "ksh"]);

const SHELL_LONG_FLAGS_WITH_VALUE = new Set(["--rcfile", "--init-file"]);

const SSH_FLAGS_WITH_VALUE = new Set("BbcDEeFIiJLlmOoPpQRSWw");

const MAX_NESTING = 64;

const HEREDOC_WORD = /^-?[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|\\?([A-Za-z_][\w-]*))/;

/** Splits a shell command into words, per simple command, with quotes and comments removed.
 * A `$( )` or a backtick inside double quotes adds its own commands. A here-document's body is
 * read as commands only when a shell runs it (`bash <<EOF`, `ssh host <<EOF`, `cat <<EOF | bash`). */
export const splitCommand = (command: string): string[][] => scanCommands(command, 0, false, 0).commands;

const scanCommands = (command: string, from: number, isSubstitution: boolean, depth: number): Scan => {
  const commands: string[][] = [];
  const pipes = new Map<string[], string[]>();
  let pipeFrom: string[] | undefined;
  let words: string[] = [];
  let word = "";
  let hasWord = false;
  let quote: '"' | "'" | "" = "";
  let parens = 0;
  let heredocs: Heredoc[] = [];
  const endWord = () => {
    if (hasWord) {
      words.push(word);
    }
    word = "";
    hasWord = false;
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) {
      commands.push(words);
      if (pipeFrom !== undefined) {
        pipes.set(pipeFrom, words);
      }
    }
    pipeFrom = undefined;
    words = [];
  };
  const canNest = depth < MAX_NESTING;
  for (let i = from; i < command.length; i++) {
    const ch = command[i] ?? "";
    if (quote === "'") {
      if (ch === quote) {
        quote = "";
      } else {
        word += ch;
      }
      continue;
    }
    if (quote === '"') {
      if (ch === quote) {
        quote = "";
      } else if (ch === "\\" && i + 1 < command.length) {
        word += command[++i];
      } else if (isArithmetic(command, i)) {
        const end = arithmeticEnd(command, i);
        word += command.slice(i, end + 1);
        i = end;
      } else if (canNest && ch === "$" && command[i + 1] === "(") {
        const inner = scanCommands(command, i + 2, true, depth + 1);
        appendAll(commands, inner.commands);
        word += command.slice(i, inner.end + 1);
        i = inner.end;
      } else if (canNest && ch === "`") {
        const end = backtickEnd(command, i);
        const inner = scanCommands(command.slice(i + 1, end), 0, false, depth + 1);
        appendAll(commands, inner.commands);
        word += command.slice(i, end + 1);
        i = end;
      } else {
        word += ch;
      }
      continue;
    }
    const heredoc = heredocAt(command, i);
    if (isArithmetic(command, i)) {
      const end = arithmeticEnd(command, i);
      word += command.slice(i, end + 1);
      hasWord = true;
      i = end;
    } else if (heredoc !== undefined) {
      endWord();
      heredocs.push({ delimiter: heredoc.delimiter, owner: words });
      i = heredoc.end - 1;
    } else if (ch === "#" && !hasWord) {
      i = lineEnd(command, i) - 1;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      hasWord = true;
    } else if (ch === "\\" && i + 1 < command.length) {
      const nextCh = command[++i];
      if (nextCh !== "\n") {
        word += nextCh;
        hasWord = true;
      }
    } else if (ch === " " || ch === "\t") {
      endWord();
    } else if (ch === "\n") {
      endCommand();
      if (heredocs.length > 0) {
        const read = readHeredocs(command, i + 1, heredocs);
        for (const body of read.bodies) {
          if (canNest && runsBody(body.owner, pipes)) {
            appendAll(commands, scanCommands(body.text, 0, false, depth + 1).commands);
          }
        }
        i = read.end - 1;
        heredocs = [];
      }
    } else if (ch === "|" && command[i + 1] === "|") {
      endCommand();
      i++;
    } else if (ch === "|") {
      const piped = words;
      endCommand();
      pipeFrom = piped;
      if (command[i + 1] === "&") {
        i++;
      }
    } else if (ch === ")" && isSubstitution && parens === 0) {
      endCommand();
      return { commands, end: i };
    } else if (ch === "(") {
      parens++;
      endCommand();
    } else if (ch === ")") {
      parens = Math.max(parens - 1, 0);
      endCommand();
    } else if (ch === "$" && command[i + 1] === "(") {
      parens++;
      endCommand();
      i++;
    } else if (ch === ";" || ch === "&" || ch === "`") {
      endCommand();
    } else {
      word += ch;
      hasWord = true;
    }
  }
  endCommand();
  return { commands, end: command.length };
};

const appendAll = (target: string[][], source: readonly string[][]) => {
  for (const item of source) {
    target.push(item);
  }
};

const lineEnd = (command: string, from: number): number => {
  const at = command.indexOf("\n", from);
  if (at < 0) {
    return command.length;
  }
  return at;
};

const isArithmetic = (command: string, at: number): boolean =>
  command[at] === "$" && command[at + 1] === "(" && command[at + 2] === "(";

const arithmeticEnd = (command: string, at: number): number => {
  let depth = 0;
  for (let i = at + 1; i < command.length; i++) {
    if (command[i] === "(") {
      depth++;
    } else if (command[i] === ")") {
      depth--;
      if (depth === 0) {
        return i;
      }
    }
  }
  return command.length - 1;
};

const backtickEnd = (command: string, at: number): number => {
  const close = command.indexOf("`", at + 1);
  if (close < 0) {
    return command.length;
  }
  return close;
};

/** The `<<WORD` at `at`, unless it is a here-string (`<<<`) or not a here-document at all. */
const heredocAt = (command: string, at: number): { delimiter: string; end: number } | undefined => {
  if (command[at] !== "<" || command[at + 1] !== "<" || command[at + 2] === "<" || command[at - 1] === "<") {
    return undefined;
  }
  const match = HEREDOC_WORD.exec(command.slice(at + 2));
  const delimiter = match?.[1] ?? match?.[2] ?? match?.[3];
  if (match === null || delimiter === undefined) {
    return undefined;
  }
  return { delimiter, end: at + 2 + match[0].length };
};

/** Reads the bodies of the here-documents that start on one line; `end` is where the next line starts. */
const readHeredocs = (
  command: string,
  from: number,
  heredocs: readonly Heredoc[],
): { bodies: HeredocBody[]; end: number } => {
  const bodies: HeredocBody[] = [];
  let at = from;
  for (const heredoc of heredocs) {
    const lines: string[] = [];
    while (at < command.length) {
      const stop = lineEnd(command, at);
      const line = command.slice(at, stop);
      at = stop + 1;
      if (line.trim() === heredoc.delimiter) {
        break;
      }
      lines.push(line);
    }
    bodies.push({ owner: heredoc.owner, text: lines.join("\n") });
  }
  return { bodies, end: at };
};

const runsBody = (owner: string[], pipes: ReadonlyMap<string[], string[]>): boolean =>
  readsCommandsFromStdin(owner) || readsCommandsFromStdin(pipes.get(owner) ?? []);

const readsCommandsFromStdin = (rawWords: string[]): boolean => {
  const [name = "", ...args] = commandWords(rawWords);
  if (baseName(name) === "ssh") {
    return sshRunsStdin(args);
  }
  return shellRunsStdin(name, args);
};

const shellRunsStdin = (name: string, args: readonly string[]): boolean => {
  if (!SHELLS.has(baseName(name))) {
    return false;
  }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? "";
    const isShortGroup = /^[-+][A-Za-z]+$/.test(arg);
    if (arg === "--" || arg === "-") {
      return i + 1 >= args.length;
    }
    if (!/^[-+]/.test(arg)) {
      return false;
    }
    if (isShortGroup && arg.startsWith("-") && arg.includes("c")) {
      return false;
    }
    if (isShortGroup && arg.startsWith("-") && arg.includes("s")) {
      return true;
    }
    if (SHELL_LONG_FLAGS_WITH_VALUE.has(arg) || (isShortGroup && /[oO]/.test(arg))) {
      i++;
    }
  }
  return true;
};

const sshRunsStdin = (args: readonly string[]): boolean => {
  const remote = args
    .slice(sshDestinationAt(args) + 1)
    .join(" ")
    .trim();
  if (remote === "") {
    return true;
  }
  const [name = "", ...rest] = commandWords(remote.split(/\s+/));
  return shellRunsStdin(name, rest);
};

const sshDestinationAt = (args: readonly string[]): number => {
  let i = 0;
  while (i < args.length) {
    const arg = args[i] ?? "";
    if (arg === "--") {
      return i + 1;
    }
    if (!arg.startsWith("-") || arg === "-") {
      return i;
    }
    i += sshOptionWidth(arg);
  }
  return i;
};

const sshOptionWidth = (arg: string): number => {
  for (let at = 1; at < arg.length; at++) {
    if (SSH_FLAGS_WITH_VALUE.has(arg.charAt(at))) {
      if (at === arg.length - 1) {
        return 2;
      }
      return 1;
    }
  }
  return 1;
};
