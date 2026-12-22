import { baseName } from "../../../common/format";

const PREFIX_WORDS = new Set(["if", "while", "until", "do", "then", "else", "elif", "!", "{"]);

type Wrapper = {
  valueFlags: ReadonlySet<string>;
  operand: RegExp | null;
};

const DURATION = /^\d+(\.\d+)?[smhd]?$/;

const NO_FLAGS: ReadonlySet<string> = new Set();

const WRAPPERS: ReadonlyMap<string, Wrapper> = new Map([
  [
    "sudo",
    {
      valueFlags: new Set([
        "-u",
        "--user",
        "-g",
        "--group",
        "-h",
        "--host",
        "-p",
        "--prompt",
        "-C",
        "--close-from",
        "-D",
        "--chdir",
        "-R",
        "--chroot",
        "-r",
        "--role",
        "-t",
        "--type",
        "-T",
        "--command-timeout",
        "-U",
        "--other-user",
      ]),
      operand: null,
    },
  ],
  ["doas", { valueFlags: new Set(["-u", "-C"]), operand: null }],
  [
    "env",
    {
      valueFlags: new Set(["-u", "--unset", "-C", "--chdir"]),
      operand: null,
    },
  ],
  ["nice", { valueFlags: new Set(["-n", "--adjustment"]), operand: null }],
  [
    "ionice",
    {
      valueFlags: new Set(["-c", "--class", "-n", "--classdata"]),
      operand: null,
    },
  ],
  [
    "stdbuf",
    {
      valueFlags: new Set(["-i", "-o", "-e", "--input", "--output", "--error"]),
      operand: null,
    },
  ],
  [
    "time",
    {
      valueFlags: new Set(["-f", "--format", "-o", "--output"]),
      operand: null,
    },
  ],
  ["command", { valueFlags: NO_FLAGS, operand: null }],
  ["exec", { valueFlags: new Set(["-a"]), operand: null }],
  ["nohup", { valueFlags: NO_FLAGS, operand: null }],
  [
    "timeout",
    {
      valueFlags: new Set(["-s", "--signal", "-k", "--kill-after"]),
      operand: DURATION,
    },
  ],
  [
    "xargs",
    {
      valueFlags: new Set(["-I", "-n", "-P", "-L", "-d", "-E", "-s", "-a"]),
      operand: null,
    },
  ],
]);

const CONTAINER_EXECS: readonly (readonly string[])[] = [
  ["docker", "exec"],
  ["podman", "exec"],
  ["docker", "compose", "exec"],
  ["podman", "compose", "exec"],
  ["docker-compose", "exec"],
];

const CONTAINER_EXEC_VALUE_FLAGS = new Set([
  "-e",
  "--env",
  "--env-file",
  "-u",
  "--user",
  "-w",
  "--workdir",
  "--detach-keys",
  "--index",
]);

export const commandWords = (words: string[]): string[] => {
  let i = 0;
  while (i < words.length) {
    const next = afterPrefix(words, i);
    if (next === i) {
      break;
    }
    i = next;
  }
  return words.slice(i);
};

const afterPrefix = (words: string[], at: number): number => {
  const word = words[at] ?? "";
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(word) || PREFIX_WORDS.has(word)) {
    return at + 1;
  }
  const wrapper = WRAPPERS.get(baseName(word));
  if (wrapper !== undefined) {
    return afterOperand(words, skipFlags(words, at + 1, wrapper.valueFlags), wrapper.operand);
  }
  return afterContainerExec(words, at);
};

const afterOperand = (words: string[], at: number, operand: RegExp | null): number => {
  if (operand !== null && operand.test(words[at] ?? "")) {
    return at + 1;
  }
  return at;
};

const afterContainerExec = (words: string[], at: number): number => {
  if (baseName(words[at] ?? "") === "kubectl" && words[at + 1] === "exec") {
    const dashes = words.indexOf("--", at + 2);
    if (dashes > at) {
      return dashes + 1;
    }
    return at;
  }
  const form = CONTAINER_EXECS.find((parts) => isFormAt(words, at, parts));
  if (form === undefined) {
    return at;
  }
  return skipFlags(words, at + form.length, CONTAINER_EXEC_VALUE_FLAGS) + 1;
};

const isFormAt = (words: readonly string[], at: number, parts: readonly string[]): boolean =>
  parts.every((part, index) => {
    const word = words[at + index] ?? "";
    if (index === 0) {
      return baseName(word) === part;
    }
    return word === part;
  });

const skipFlags = (words: string[], from: number, valueFlags: ReadonlySet<string>): number => {
  let i = from;
  while ((words[i] ?? "").startsWith("-")) {
    i += flagWidth(words[i] ?? "", valueFlags);
  }
  return i;
};

const flagWidth = (flag: string, valueFlags: ReadonlySet<string>): number => {
  if (valueFlags.has(flag)) {
    return 2;
  }
  return 1;
};
