#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, posix, resolve, sep } from "node:path";


export function parseShell(src) {
  const out = [];
  lex(src, 0, null, out, {});
  return out;
}

function lex(src, start, term, out, outer) {
  let i = start;
  let shell = { outer };
  let cmd = { words: [], dyn: [], quoted: [], redirects: [] };
  let word = null;
  let dynamic = false;
  let quoted = false;
  let pending = null;
  let depth = 0;
  let previous = null;
  let piped = false;
  const heredocs = [];

  const add = (s) => {
    word = (word ?? "") + s;
  };
  const endWord = () => {
    if (word === null) return;
    if (pending) {
      const redirect = { op: pending, target: word };
      if (pending === "<<" || pending === "<<-") heredocs.push(redirect);
      cmd.redirects.push(redirect);
      pending = null;
    } else {
      cmd.words.push(word);
      cmd.dyn.push(dynamic);
      cmd.quoted.push(quoted);
    }
    word = null;
    dynamic = false;
    quoted = false;
  };
  const endCmd = () => {
    endWord();
    if (cmd.words.length || cmd.redirects.length) {
      if (piped) cmd.input = previous ?? "a group";
      piped = false;
      previous = cmd;
      cmd.shell = shell;
      out.push(cmd);
    }
    cmd = { words: [], dyn: [], quoted: [], redirects: [] };
  };
  const skipHeredocs = (k) => {
    for (const h of heredocs.splice(0)) {
      h.body = "";
      while (k < src.length) {
        const nl = src.indexOf("\n", k);
        const end = nl < 0 ? src.length : nl;
        const line = h.op === "<<-" ? src.slice(k, end).replace(/^\t+/, "") : src.slice(k, end);
        k = end + 1;
        if (line === h.target) break;
        h.body += `${line}\n`;
      }
    }
    return Math.min(k, src.length);
  };
  const dollar = (k) => {
    const n = src[k + 1];
    dynamic = true;
    if (n === "(" && src[k + 2] === "(") {
      let d = 0;
      let j = k + 1;
      for (; j < src.length; j++) {
        if (src[j] === "(") d++;
        else if (src[j] === ")" && --d === 0) break;
      }
      add("$((...))");
      return j + 1;
    }
    if (n === "(") {
      const j = lex(src, k + 2, ")", out, shell);
      dynamic = src.slice(k + 2, j - 1) || true;
      add("$(...)");
      return j;
    }
    if (n === "{") {
      const j = src.indexOf("}", k);
      const end = j < 0 ? src.length : j + 1;
      add(src.slice(k, end));
      return end;
    }
    if (n === "'") {
      dynamic = false;
      const j = src.indexOf("'", k + 2);
      const end = j < 0 ? src.length : j;
      add(src.slice(k + 2, end));
      return end + 1;
    }
    const m = /^[A-Za-z_][A-Za-z0-9_]*|^[0-9?$!#*@-]/.exec(src.slice(k + 1));
    if (m) {
      add(`$${m[0]}`);
      return k + 1 + m[0].length;
    }
    dynamic = false;
    add("$");
    return k + 1;
  };
  const double = (k) => {
    if (word === null) word = "";
    while (k < src.length && src[k] !== '"') {
      const c = src[k];
      if (c === "\\" && '$`"\\\n'.includes(src[k + 1] ?? "")) {
        if (src[k + 1] !== "\n") add(src[k + 1]);
        k += 2;
      } else if (c === "$") {
        k = dollar(k);
        quoted = true;
      } else if (c === "`") {
        k = lex(src, k + 1, "`", out, shell);
        add("$(...)");
        dynamic = true;
      } else {
        add(c);
        k++;
      }
    }
    return k + 1;
  };

  while (i < src.length) {
    const c = src[i];
    if (term === ")" && c === ")" && depth === 0) {
      endCmd();
      return i + 1;
    }
    if (term === "`" && c === "`") {
      endCmd();
      return i + 1;
    }
    if (c === "\\") {
      if (src[i + 1] !== "\n") add(src[i + 1] ?? "");
      i += 2;
    } else if (c === "'") {
      const j = src.indexOf("'", i + 1);
      const end = j < 0 ? src.length : j;
      add(src.slice(i + 1, end));
      i = end + 1;
    } else if (c === '"') i = double(i + 1);
    else if (c === "$") i = dollar(i);
    else if (c === "`") {
      i = lex(src, i + 1, "`", out, shell);
      add("$(...)");
      dynamic = true;
    } else if (c === "#" && word === null) {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === " " || c === "\t") {
      endWord();
      i++;
    } else if (c === "\n") {
      endCmd();
      i = skipHeredocs(i + 1);
    } else if (c === "&" && src[i + 1] === ">") {
      endWord();
      pending = src[i + 2] === ">" ? "&>>" : "&>";
      i += pending.length;
    } else if (c === ";" || c === "|" || c === "&") {
      if (c !== ";" && src[i + 1] !== c) cmd.forked = true;
      endCmd();
      piped = c === "|" && src[i + 1] !== "|";
      i += src[i + 1] === c || (c === "|" && src[i + 1] === "&") || (c === ";" && src[i + 1] === "&") ? 2 : 1;
    } else if (c === "(" && word === null) {
      endCmd();
      depth++;
      shell = { outer: shell };
      i++;
    } else if (c === ")") {
      endCmd();
      if (depth > 0) {
        depth--;
        shell = shell.outer;
      }
      previous = null;
      i++;
    } else if ((c === "<" || c === ">") && src[i + 1] === "(") {
      endWord();
      i = lex(src, i + 2, ")", out, shell);
    } else if (c === "<" || c === ">") {
      if (word !== null && /^\d+$/.test(word) && !dynamic) word = null;
      else endWord();
      const ahead = src.slice(i, i + 3);
      const op =
        ["<<<", "<<-", "<<", ">>", ">|", ">&", "<&", "<>"].find((o) => ahead.startsWith(o)) ?? c;
      pending = op;
      i += op.length;
    } else {
      add(c);
      i++;
    }
  }
  endCmd();
  return i;
}


const KEYWORDS = new Set(["!", "{", "}", "if", "then", "else", "elif", "fi", "do", "done", "while", "until", "esac", "coproc"]);
const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh"]);
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;

const SHELL_VALUES = /^(?:[-+][a-zA-Z]*[oO]|--rcfile|--init-file)$/;

function readsStdin(argv) {
  for (let k = 1; k < argv.length; k++) {
    const a = argv[k];
    if (a === "-" || a === "/dev/stdin" || /^-[a-zA-Z]*s/.test(a)) return true;
    if (SHELL_VALUES.test(a)) k++;
    else if (!/^[-+]./.test(a)) return false;
  }
  return true;
}

function commandsFedTo(raw, shell, seen) {
  const fed = raw.redirects.filter((r) => ["<<", "<<-", "<<<"].includes(r.op));
  if (fed.length) return fed.flatMap((r) => commandsOf(r.body ?? r.target, seen));
  if (!raw.input) return [];
  const text = printedBy(raw.input);
  const commands = text === null ? [] : commandsOf(text, seen);
  const readable = text !== null && !commands.some((c) => c.prog.startsWith("$"));
  return readable ? commands : [{ prog: shell, argv: [shell], dyn: [false], redirects: [], unreadable: true }];
}

function printedBy(input) {
  const words = input === "a group" ? [] : input.words.slice(input.words.findIndex((w) => !ASSIGN.test(w)));
  const unescape = (t) => t.replace(/\\([nt\\])/g, (_, c) => ({ n: "\n", t: "\t", "\\": "\\" })[c]);
  if (words[0] === "echo") {
    const from = words.findIndex((w, k) => k > 0 && !/^-[neE]+$/.test(w));
    return from < 0 ? "" : unescape(words.slice(from).join(" "));
  }
  if (words[0] !== "printf") return null;
  const [format = "", ...args] = words.slice(words[1] === "--" ? 2 : 1);
  let out = "";
  do {
    const left = args.length;
    out += unescape(format).replace(/%(%|[-+ #0]*[\d.]*[a-zA-Z])/g, (_, s) => (s === "%" ? s : (args.shift() ?? "")));
    if (args.length === left) break;
  } while (args.length);
  return out;
}

const CONTAINER_TOOLS = new Set(["docker", "docker-compose", "podman", "podman-compose"]);
const DOCKER_GROUPS = new Set(
  "builder buildx compose config container context image manifest network plugin pod secret service stack swarm system volume".split(" "),
);
const DOCKER_VALUES = new Set("-c --context -H --host -l --log-level --config --tlscacert --tlscert --tlskey".split(" "));
const COMPOSE_VALUES = new Set(
  "-f --file -p --project-name --profile --env-file --project-directory --parallel --progress --ansi".split(" "),
);
const RUN_SWITCHES = new Set(
  (
    "--detach --disable-content-trust --help --init --interactive --no-healthcheck --oom-kill-disable --privileged " +
    "--publish-all --read-only --rm --sig-proxy --tty --quiet --build --remove-orphans --no-TTY --no-tty --no-deps " +
    "--quiet-pull --quiet-build --service-ports --use-aliases --use-api-socket --replace"
  ).split(" "),
);

function dockerCall(argv) {
  let k = 1;
  const skip = (values) => {
    while (argv[k]?.startsWith("-")) k += values.has(argv[k]) ? 2 : 1;
  };
  let group = basename(argv[0]).endsWith("-compose") ? "compose" : "";
  if (!group) skip(DOCKER_VALUES);
  const engine = [basename(argv[0]), ...argv.slice(1, k)];
  if (!group && DOCKER_GROUPS.has(argv[k])) group = argv[k++];
  if (group === "compose") skip(COMPOSE_VALUES);
  const sub = argv[k++] ?? "";
  const at = k;
  const runs = ["exec", "run"].includes(sub) || (sub === "create" && group !== "compose");
  if (!runs || !["", "container", "compose"].includes(group)) return { engine, group, sub, at, own: argv.slice(at) };
  let nameAt;
  let entry;
  while (argv[k]?.startsWith("-") && argv[k] !== "--") {
    const a = argv[k];
    const next = a.startsWith("--") ? !a.includes("=") && !RUN_SWITCHES.has(a) : /^-[diPqtT]*[^diPqtT]$/.test(a);
    if (/^--name(=|$)/.test(a)) nameAt = next ? k + 1 : k;
    if (/^--entrypoint(=|$)/.test(a)) entry = next ? argv[k + 1] : a.slice(a.indexOf("=") + 1);
    k += next ? 2 : 1;
  }
  if (argv[k] === "--") k++;
  return { engine, group, sub, at, own: argv.slice(at, k), nameAt, entry, innerAt: k + 1 };
}

// The words that set the variable `word` stands for, or only name it, as in `read H`. `text` is what follows the name.
function settersOf(raws, word) {
  const name = /^\$(?:(\w+)|\{(\w+)\})$/.exec(word)?.slice(1).find(Boolean);
  if (!name) return [];
  return raws.flatMap((raw, at) =>
    raw.words.flatMap((w, k) => {
      const text = w.slice(name.length);
      return w.startsWith(name) && /^(?:$|\+?=)/.test(text) ? [{ raw, at, k, text }] : [];
    }),
  );
}

const OPENS = new Set(["{", "if", "while", "until", "for", "select", "case"]);
const CLOSES = new Set(["}", "fi", "done", "esac"]);

// Whether what one command sets is still set at a later one: a subshell, a pipe's part and the background keep it.
function reaches(raws, from, to) {
  let shell = raws[to].shell;
  while (shell && shell !== raws[from].shell) shell = shell.outer;
  if (!shell) return false;
  const groups = [];
  for (let at = 0; at < to; at++) {
    const { words, input, forked } = raws[at];
    const opened = groups.length;
    for (const word of words) {
      if (OPENS.has(word)) groups.push({ at, piped: input !== undefined });
      else if (CLOSES.has(word)) {
        const group = groups.pop();
        if (group?.at <= from && from <= at && (group.piped || forked)) return false;
      } else if (!KEYWORDS.has(word)) break;
    }
    if (at === from && (forked || (input !== undefined && groups.length === opened))) return false;
  }
  return true;
}

const DECLARES = new Set(["export", "readonly", "local", "declare", "typeset"]);
// Each set that is looked at costs a walk through the whole line, and the hook has ten seconds.
const SETS_TRIED = 8;

// What a variable holds at a command: the last text set before it in the same shell, or null when that can't be read.
export function valueOf(raws, before, word) {
  const sets = settersOf(raws, word).filter((set) => set.at < before);
  for (const { raw, at, text } of sets.slice(-SETS_TRIED).reverse()) {
    if (!reaches(raws, at, before)) continue;
    const words = raw.words.slice(raw.words.findIndex((w) => !KEYWORDS.has(w)));
    const declares = DECLARES.has(words[0]);
    if (text.startsWith("=") ? !declares && !words.every((w) => ASSIGN.test(w)) : declares && !text) continue;
    return text.startsWith("=") ? text.slice(1) : null;
  }
  return null;
}

function assignedTo(raws, before, word) {
  const sets = settersOf(raws, word);
  const [set] = sets;
  if (sets.length !== 1 || set.at >= before || !set.raw.words.every((w) => ASSIGN.test(w))) return true;
  return set.text === "=$(...)" ? set.raw.dyn[set.k] : true;
}

const MISE_VALUES = new Set(
  (
    "-C --cd -E --env -j --jobs --log-level --allow-env --allow-net --allow-connect-port --allow-read --allow-write " +
    "--allow-unix --secrets"
  ).split(" "),
);

// Where `mise exec` puts the command: after `--`, or in the shell line of `-c`.
function miseCall(argv) {
  let exec = false;
  for (let k = 1; k < argv.length; k++) {
    const a = argv[k];
    if (exec && a === "--") return { at: k + 1 };
    if (exec && /^(?:-[qvy]*c|--command)$/.test(a)) return { line: argv[k + 1] ?? "" };
    const joined = exec && /^(?:--command=|-[qvy]*c=?)([^]+)$/.exec(a);
    if (joined) return { line: joined[1] };
    if (MISE_VALUES.has(a)) k++;
    else if (!exec && !a.startsWith("-")) {
      if (a !== "exec" && a !== "x") return null;
      exec = true;
    }
  }
  return null;
}

// Where `flock` puts it: after the lock's file, or in the shell line of `-c`.
function flockCall(argv) {
  let k = 1;
  while (argv[k]?.startsWith("-")) k += /^(?:-[a-zA-Z]*[wE]|--(?:wait|timeout|conflict-exit-code))$/.test(argv[k]) ? 2 : 1;
  if (/^(?:-c|--command)$/.test(argv[k + 1] ?? "")) return { line: argv[k + 2] ?? "" };
  return argv.length > k + 1 ? { at: k + 1 } : null;
}

const SCRIPT = /\.sh$/;

function scriptAt(argv, textAt) {
  let k = 0;
  if (SHELLS.has(basename(argv[0])))
    for (k = 1; /^[-+]./.test(argv[k] ?? ""); k++) {
      if (/^-[a-zA-Z]*[cs][a-zA-Z]*$/.test(argv[k])) return -1;
      if (SHELL_VALUES.test(argv[k])) k++;
    }
  return SCRIPT.test(textAt(k)[0] ?? "") ? k : -1;
}

// Where a script that runs its arguments puts the command: at its first word that isn't an option, a number or
// `NAME=value`, when that names a program. A name with nothing behind it is a plain word, as in `count.sh git`.
function wrappedAt(argv, redirects, textAt) {
  let k = scriptAt(argv, textAt) + 1;
  if (!k) return 0;
  while (/^(?:-|\d[\d.]*$)/.test(argv[k] ?? "") || ASSIGN.test(argv[k] ?? "")) k++;
  const [word = "", ...more] = textAt(k);
  const name = word.replace(/^.*\/s?bin\//, "").replace(/^python[\d.]+$/, "python");
  if (!SCRIPT.test(word) && !PROGRAMS.has(name)) return 0;
  return more.length || argv.length > k + 1 || redirects.some((r) => r.op.startsWith("<<")) ? k : 0;
}

// Commands a shell of their own runs: a folder one of them moves to is left behind with that shell.
function apart(commands) {
  const shell = {};
  return commands.map((c) => ({ ...c, shells: [shell, ...(c.shells ?? [])] }));
}

export function commandsOf(src, seen = 0) {
  const result = [];
  const raws = parseShell(src);
  for (const [index, raw] of raws.entries()) {
    let argv = [...raw.words];
    let dyn = raw.dyn.map((d, k) => (d === true ? assignedTo(raws, index, raw.words[k]) : d));
    let quoted = raw.quoted;
    let viaXargs = false;
    let inside = false;
    const nest = (commands) => result.push(...(inside ? commands.map((c) => ({ ...c, inside })) : commands));
    const shift = (n = 1) => {
      argv = argv.slice(n);
      dyn = dyn.slice(n);
      quoted = quoted.slice(n);
    };
    // A program's word as the shell reads it: a variable that is set on the same line gives its text.
    const textAt = (k) => {
      const value = dyn[k] === true ? valueOf(raws, index, argv[k]) : null;
      if (value === null) return argv.slice(k, k + 1);
      return quoted[k] ? [value] : value.split(/\s+/).filter(Boolean);
    };
    // The outer program stays a command of its own: a read-only agent may not run it.
    const keepOuter = () => result.push({ prog: basename(argv[0]), argv, dyn, redirects: raw.redirects, viaXargs, inside });
    for (let guard = 0; guard < 20 && argv.length; guard++) {
      const head = argv[0];
      const prog = basename(head);
      const words = textAt(0);
      if (words.length !== 1 || words[0] !== head) {
        keepOuter();
        shift();
        argv = [...words, ...argv];
        dyn = [...words.map((w) => w.includes("$")), ...dyn];
        quoted = [...words.map(() => false), ...quoted];
        continue;
      }
      const wrapped = wrappedAt(argv, raw.redirects, textAt);
      if (KEYWORDS.has(head) || head === "time") shift();
      else if (ASSIGN.test(head)) shift();
      else if (prog === "sudo") {
        shift();
        while (argv[0]?.startsWith("-")) shift(["-u", "-g", "-C", "-h", "-p", "-U"].includes(argv[0]) ? 2 : 1);
      } else if (prog === "env") {
        shift();
        while (argv.length && (argv[0].startsWith("-") || ASSIGN.test(argv[0]))) {
          if ((argv[0] === "-S" || argv[0] === "--split-string") && argv[1] && seen < 5) {
            nest(commandsOf(argv[1], seen + 1));
            shift(2);
          } else shift(["-u", "-C", "--unset", "--chdir"].includes(argv[0]) ? 2 : 1);
        }
      } else if (["nohup", "command", "builtin", "setsid", "exec"].includes(prog)) {
        shift();
        while (argv[0]?.startsWith("-")) shift(argv[0] === "-a" ? 2 : 1);
      } else if (prog === "nice" || prog === "ionice") {
        shift();
        while (argv[0]?.startsWith("-")) shift(["-n", "-c", "-p"].includes(argv[0]) ? 2 : 1);
      } else if (prog === "timeout") {
        shift();
        while (argv[0]?.startsWith("-")) shift(["-s", "-k", "--signal", "--kill-after"].includes(argv[0]) ? 2 : 1);
        shift();
      } else if (prog === "stdbuf") {
        shift();
        while (argv[0]?.startsWith("-")) shift();
      } else if (prog === "xargs") {
        viaXargs = true;
        shift();
        while (argv[0]?.startsWith("-")) shift(["-I", "-n", "-P", "-L", "-s", "-d", "-E", "-a"].includes(argv[0]) ? 2 : 1);
      } else if (wrapped) {
        keepOuter();
        shift(wrapped);
      } else if (SHELLS.has(prog) && seen < 5) {
        const flag = argv.findIndex((a, k) => k > 0 && /^-[a-zA-Z]*c[a-zA-Z]*$/.test(a));
        if (flag > 0 && argv[flag + 1] !== undefined) nest(apart(commandsOf(argv[flag + 1], seen + 1)));
        else if (flag < 0 && readsStdin(argv)) nest(apart(commandsFedTo(raw, prog, seen + 1)));
        break;
      } else if ((prog === "mise" || prog === "flock") && seen < 5) {
        const call = prog === "mise" ? miseCall(argv) : flockCall(argv);
        if (!call) break;
        keepOuter();
        if (call.line === undefined) shift(call.at);
        else {
          nest(apart(commandsOf(call.line, seen + 1)));
          argv = [];
        }
      } else if (prog === "eval" && seen < 5) {
        nest(commandsOf(argv.slice(1).join(" "), seen + 1));
        argv = [];
      } else if (CONTAINER_TOOLS.has(prog)) {
        const { innerAt, entry } = dockerCall(argv);
        if (innerAt === undefined) break;
        keepOuter();
        shift(innerAt);
        if (entry) {
          argv = [entry, ...argv];
          dyn = [false, ...dyn];
          quoted = [false, ...quoted];
        }
        inside = true;
      } else break;
    }
    if (!argv.length && !raw.redirects.length) continue;
    result.push({ prog: argv.length ? basename(argv[0]) : "", argv, dyn, redirects: raw.redirects, viaXargs, inside });
  }
  return result;
}

export function gitSub(argv) {
  let k = 1;
  while (k < argv.length && argv[k].startsWith("-")) {
    const a = argv[k];
    k += ["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--config-env"].includes(a) ? 2 : 1;
  }
  return { sub: argv[k] ?? "", rest: argv.slice(k + 1), globals: argv.slice(1, k) };
}

const ENV_BASE = /^\.env($|[.\-_*?[]|rc$)/;
const ENV_OK = /^\.env\.(example|sample|template)$/;

export function isEnvPath(word) {
  if (typeof word !== "string" || !word) return false;
  const candidates = [word, ...word.split(/[=:,]/).slice(1)];
  return candidates.some((c) => {
    if (/\s/.test(c)) return false;
    const base = c.split("/").pop();
    return ENV_BASE.test(base) && !ENV_OK.test(base);
  });
}

const INPUT_VALUES = new Set("-W -X -r --require --import --input-type".split(" "));

function inlineScripts({ argv, redirects }) {
  const scripts = [];
  let fromInput = true;
  for (let k = 1; k < argv.length && argv[k] !== "-" && argv[k] !== "/dev/stdin"; k++) {
    const takesScript = /^(?:-[a-zA-Z]*[cep]|--eval|--print)$/.test(argv[k]);
    // `--eval=code`, and `-c'code'` as the shell hands it over: one word, told from a cluster by what isn't a letter.
    const joined = /^(?:--(?:eval|print)=|-[ce](?=[^]*[^a-zA-Z]))([^]+)$/.exec(argv[k]);
    if (joined) scripts.push(joined[1]);
    else if (takesScript && /^[^-]/.test(argv[k + 1] ?? "")) scripts.push(argv[++k]);
    else if (INPUT_VALUES.has(argv[k])) k++;
    else if (!argv[k].startsWith("-") && argv[k] !== "run") fromInput = false;
  }
  if (scripts.length || !fromInput) return scripts;
  return redirects.filter((r) => ["<<", "<<-", "<<<"].includes(r.op)).map((r) => r.body ?? r.target);
}

const STARTS =
  "run|call|Popen|system|popen|check_call|check_output|getoutput|exec|execSync|execFile|execFileSync|spawn|spawnSync";
const LITERAL = [
  String.raw`"""(?:[^\\]|\\[^])*?"""|'''(?:[^\\]|\\[^])*?'''`,
  String.raw`"(?:[^\\"\n]|\\[^])*"|'(?:[^\\'\n]|\\[^])*'|\x60(?:[^\\\x60]|\\[^])*\x60`,
].join("|");
const PREFIX = "[rbfuRBFU]{0,2}";
// A call with its bracket, unless a regular expression is what it is called on: `/x/.exec(...)`.
const BRACKETED = String.raw`(?<!\/[dgimsuvy]*\.)\b(?:${STARTS})\s*\(\s*[[(]?\s*${PREFIX}`;
// Perl and Ruby call without a bracket, at a statement's start: elsewhere the words are part of a text.
const BARE = String.raw`(?:^|[;{\n=]|\b(?:and|or|do|then|else|begin)|(?:\{|\bdo)[ \t]*\|[^|\n]*\|)[ \t]*(?:\w+(?:\.|::))*\b(?:${STARTS})\s*\[?\s*${PREFIX}`;
const reader = (comment, ...calls) => ({
  tokens: new RegExp(String.raw`\\[^]|${comment}|${LITERAL}`, "g"),
  startsAt: new RegExp(`(?<=${calls.join("|")})`, "y"),
});
const JS = reader(String.raw`\/\/.*|\/\*[^]*?\*\/`, BRACKETED);
const OTHER = reader("#.*", BRACKETED, BARE);
const READERS = new Map(Object.entries({ node: JS, bun: JS, deno: JS, python: OTHER, perl: OTHER, ruby: OTHER }));
const NEXT_ARGUMENT = /^[\s,[\]]*[rbfuRBFU]{0,2}$/;

function textOf([literal]) {
  const quotes = /^(?:"""|''')/.test(literal) ? 3 : 1;
  return literal.slice(quotes, -quotes).replace(/\\([^])/g, (_, c) => ({ n: "\n", "\n": "" })[c] ?? c);
}

function readScript(code, { tokens, startsAt }) {
  const literals = [...code.matchAll(tokens)].filter(([token]) => "\"'`".includes(token[0]));
  const commands = literals.flatMap((first, k) => {
    startsAt.lastIndex = first.index;
    if (!startsAt.test(code)) return [];
    const words = [textOf(first)];
    for (let n = k + 1; n < literals.length; n++) {
      const end = literals[n - 1].index + literals[n - 1][0].length;
      if (!NEXT_ARGUMENT.test(code.slice(end, literals[n].index))) break;
      words.push(textOf(literals[n]));
    }
    const isLine = /\s/.test(words[0]);
    return commandsOf((isLine ? words : words.map((w) => `'${w.replaceAll("'", `'\\''`)}'`)).join(" "));
  });
  const isEnvFile = (text) => !/\s/.test(text) && isEnvPath(text);
  return { commands, namesEnv: literals.some((m) => m[0].includes(".env") && isEnvFile(textOf(m))) };
}

function withInlineScripts(c, seen = 0) {
  const language = READERS.get(c.prog.replace(/^python[\d.]+$/, "python"));
  if (!language || seen >= 5) return [c];
  const scripts = inlineScripts(c).map((code) => readScript(code, language));
  const started = apart(scripts.flatMap(({ commands }) => commands)).flatMap((inner) =>
    withInlineScripts(
      { ...inner, shells: [...(c.shells ?? []), ...inner.shells], inScript: true, inside: c.inside || inner.inside },
      seen + 1,
    ),
  );
  return [...started, { ...c, namesEnv: scripts.some(({ namesEnv }) => namesEnv) }];
}

const EXCLUDE = /^--(exclude|exclude-dir|exclude-from|ignore|ignore-file|ignore-pattern)$/;

function namedEnvFile(argv) {
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    if (EXCLUDE.test(a)) {
      k++;
      continue;
    }
    if (/^--(exclude|exclude-dir|ignore|ignore-pattern)=/.test(a)) continue;
    if (isEnvPath(a)) return true;
  }
  return false;
}


const NO_ENV = "never read, copy, print or edit a .env file; name a variable by its file and key instead";
const GIT_CHANGES_CHECKOUT = new Set([
  "commit", "push", "add", "rm", "mv", "checkout", "switch", "restore", "reset", "stash", "clean", "merge",
  "rebase", "cherry-pick", "revert", "am", "apply", "tag", "branch", "pull", "worktree", "update-index", "notes",
]);

function commitSkipsHooks(rest) {
  for (const a of rest) {
    if (a === "--") return false;
    if (a === "-n") return true;
    if (/^-[a-zA-Z]{2,}$/.test(a)) {
      for (const ch of a.slice(1)) {
        if ("mFCcSt".includes(ch)) break;
        if (ch === "n") return true;
      }
    }
  }
  return false;
}

const KEEPS_WORK = "throws away uncommitted work that may not be yours; undo your own edit with Edit, or leave the file and report it";
const SQL_WIPE = /\b(?:DROP\s+(?:TABLE|DATABASE|SCHEMA|VIEW|INDEX)|TRUNCATE\b)|\bDELETE\s+FROM\s+[\w."`[\]]+\s*(?:;|$)/i;
const SQL_CLIENTS = new Set(["sqlite3", "psql", "mysql", "mariadb", "duckdb"]);

function fromHome(word) {
  const home = homedir().replace(/\/+$/, "");
  const start = ["$HOME", "${HOME}", ...(home ? [home] : [])].find((h) => word === h || word.startsWith(`${h}/`));
  return start === undefined ? word : `~${word.slice(start.length)}`;
}

function broadTarget(t) {
  const p = posix.normalize(fromHome(t).replace(/(?<=.)\/\*+$/, "")).replace(/\/+$/, "") || "/";
  if (["/", "/*", "~", ".", "..", "*"].includes(p)) return true;
  if (p.startsWith("../")) return true;
  if (/^\/tmp\/[^/]/.test(p)) return false;
  if (p.startsWith("/")) return p.split("/").filter(Boolean).length <= 2;
  if (p.startsWith("~/")) return p.slice(2).split("/").filter(Boolean).length <= 1;
  return false;
}

const IS_FILE = /\.[a-z][a-z\d]{0,4}$/i;

function checkedOutPath(rest, dirs) {
  if (rest.some((a) => /^-[a-zA-Z]*[bB]|^--orphan/.test(a))) return undefined;
  return rest.find((a) => {
    if (/^-./.test(a)) return a.startsWith("--pathspec-from-file");
    if (a === "-" || !a) return false;
    if (/[*?[]|^:/.test(a)) return true;
    return dirs.some((dir) => {
      if (dir === null) return IS_FILE.test(a);
      if (existsSync(resolve(dir, a))) return true;
      const ask = ["-C", dir, "ls-files", "--error-unmatch", "--", a];
      return spawnSync("git", ask, { stdio: "ignore", timeout: 3000 }).status === 0;
    });
  });
}

function startedHere(c, { engine, group, sub, at, own }, ctx) {
  if (c.inside || c.viaXargs || c.dyn.slice(0, at).some(Boolean)) return false;
  if (sub === "rmi" || !["", "container"].includes(group)) return false;
  const targets = own.flatMap((a, k) => (a.startsWith("-") ? [] : [{ a, dyn: c.dyn[at + k] }]));
  if (own.some((a) => a.startsWith("-") && !/^(?:-[fv]+|--force|--volumes)$/.test(a))) return false;
  return targets.length > 0 && targets.every((t) => !t.dyn && ctx.containers().has([...engine, t.a].join(" ")));
}

function containerStarted(c) {
  if (c.inside || c.viaXargs || !CONTAINER_TOOLS.has(c.prog)) return null;
  const { engine, group, sub, at, nameAt } = dockerCall(c.argv);
  if (sub !== "run" || group === "compose" || nameAt === undefined) return null;
  if (c.dyn[nameAt] || c.dyn.slice(0, at).some(Boolean)) return null;
  const name = (c.argv[nameAt] ?? "").replace(/^--name=/, "");
  const ask = [...engine.slice(1), "container", "inspect", name];
  const seen = spawnSync(engine[0], ask, { encoding: "utf8", timeout: 5000 });
  return /no such (?:container|object)/i.test(seen.stderr ?? "") ? [...engine, name].join(" ") : null;
}

function destructiveRule(c, ctx) {
  const { prog, argv, dyn } = c;
  const args = argv.slice(1);
  if (prog === "git") {
    const { sub, rest } = gitSub(argv);
    if (sub === "reset" && rest.includes("--hard")) return `git reset --hard ${KEEPS_WORK}`;
    if (sub === "checkout" && (rest.includes("--") || rest.includes(".") || rest.includes("./")))
      return `git checkout of paths ${KEEPS_WORK}`;
    if (["checkout", "switch"].includes(sub) && rest.some((a) => /^-[qdlmpt]*f|^--(?:force|disc[a-z-]*)$/.test(a)))
      return `git ${sub} -f ${KEEPS_WORK}`;
    const path = sub === "checkout" ? checkedOutPath(rest, c.dirs ?? []) : undefined;
    if (path !== undefined)
      return `git checkout ${path} checks out a path, which ${KEEPS_WORK}. For a branch of that name, use git switch`;
    if (sub === "restore" && (!rest.some((a) => a === "--staged" || /^-[a-zA-Z]*S/.test(a)) || rest.some((a) => a === "--worktree" || /^-[a-zA-Z]*W/.test(a))))
      return `git restore ${KEEPS_WORK}`;
    if (sub === "clean" && rest.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a))) return `git clean -f ${KEEPS_WORK}`;
    if (sub === "stash" && ["drop", "clear"].includes(rest[0])) return `git stash ${rest[0]} ${KEEPS_WORK}`;
  }
  if (prog === "rm" && args.some((a) => a === "--recursive" || /^-[a-zA-Z]*[rR]/.test(a))) {
    let flags = true;
    for (let k = 1; k < argv.length; k++) {
      const a = argv[k];
      if (flags && a === "--") {
        flags = false;
        continue;
      }
      if (flags && a.startsWith("-")) continue;
      const unknown = dyn[k] && a.includes("$") && !fromHome(a).startsWith("~");
      if (!unknown && broadTarget(a))
        return `rm -r ${a} is too broad; remove only the folders you made, inside the repo or your scratch folder`;
    }
  }
  if (CONTAINER_TOOLS.has(prog)) {
    const call = dockerCall(argv);
    const { group, sub, own } = call;
    const removes = ["rm", "rmi", "remove"].includes(sub);
    if (sub === "prune") return `${prog} ... prune deletes containers, images or volumes that other work needs`;
    if (removes && group === "volume") return `${prog} volume rm deletes data; leave volumes to the owner`;
    if (removes && own.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a)) && !startedHere(c, call, ctx))
      return `${prog} rm -f deletes containers that other work may need; it passes for a name this run gave with ${prog} run --name`;
    if (sub === "down" && own.some((a) => a === "-v" || a === "--volumes"))
      return `${prog} down -v deletes volumes; leave volumes to the owner`;
  }
  if (SQL_CLIENTS.has(prog) && args.some((a) => SQL_WIPE.test(a)))
    return "a DROP, TRUNCATE or DELETE without WHERE wipes data; change data only through the app's migrations or with a WHERE";
  return null;
}

const CHANGES_FILES = new Set("cp dd install ln mkdir mv patch rm rmdir rsync tee touch truncate unlink".split(" "));

// What a rule below judges, what `commandsOf` looks behind, and what names a folder the run works in.
const PROGRAMS = new Set([
  ...[SHELLS, CONTAINER_TOOLS, SQL_CLIENTS, CHANGES_FILES, READERS.keys()].flatMap((list) => [...list]),
  ..."git kill pkill killall pgrep fuser buildah sed brief-board npm pnpm yarn".split(" "),
  ..."time sudo env nohup command builtin setsid exec nice ionice timeout stdbuf xargs mise flock eval".split(" "),
]);

function writerBashRule(c) {
  const { prog, argv, redirects } = c;
  if (redirects.some(writesFile) || CHANGES_FILES.has(prog) || (prog === "sed" && sedRule(argv.slice(1), c.dyn.slice(1))))
    return "a brief is written with the Write or Edit tool, which this hook can check, not with Bash";
  return prog === "brief-board" ? boardRule(argv.slice(1)) : null;
}

function builderRule(c, ctx) {
  const { prog, argv } = c;
  if (argv.includes("--no-verify")) return "--no-verify skips the repo's hooks; fix what the hook reports instead";
  if (prog === "git") {
    const { sub, rest } = gitSub(argv);
    if (sub === "push") return "git push is the controller's job: commit locally and report the commits";
    if (sub === "commit" && commitSkipsHooks(rest)) return "git commit -n skips the repo's hooks; fix what the hook reports instead";
    if (ctx.mode !== "builder" && GIT_CHANGES_CHECKOUT.has(sub))
      return ctx.mode === "writer"
        ? `git ${sub} changes a checkout; the caller commits the brief after reading it`
        : `git ${sub} changes a checkout; a capture leaves every repo exactly as it found it`;
  }
  if (ctx.mode === "writer") {
    const why = writerBashRule(c);
    if (why) return why;
  }
  if (prog === "pkill" || prog === "killall")
    return `${prog} matches other agents' processes too; stop only the PIDs you saved, with kill <pid>`;
  if (prog === "pgrep" && argv.slice(1).some((a) => a === "--full" || /^-[a-zA-Z]*f/.test(a)))
    return "pgrep -f matches the calling shell and other agents' commands; use the PID you saved when you started the process";
  if (prog === "fuser" && argv.slice(1).some((a) => /^-[a-zA-Z]*k/.test(a)))
    return "fuser -k kills by port or file, which can hit another agent's process; stop only the PIDs you saved";
  if (CONTAINER_TOOLS.has(prog)) {
    const { group, sub, own } = dockerCall(argv);
    if (group === "buildx" || sub === "build" || own.some((a) => a === "--build" || a.startsWith("--build=")))
      return "no docker builds on this machine (local Docker fails with an I/O error, and builds load the machine)";
  }
  if (prog === "buildah") return "no container builds on this machine";
  const wipe = destructiveRule(c, ctx);
  if (wipe) return wipe;
  if (prog === "kill" && !c.inside) return killRule(c, ctx);
  return null;
}

function savedPids(source, c, ctx) {
  const [cat, ...more] = parseShell(source);
  if (more.length || cat?.words.length !== 2 || cat.words[0] !== "cat" || cat.dyn.some(Boolean)) return null;
  if (cat.redirects.some((r) => r.op !== ">" || r.target !== "/dev/null")) return null;
  const file = cat.words[1];
  const reads = ["cat", "test", "[", "[[", "ls", "echo", "printf", "kill"];
  const mayWrite = (b) =>
    b.redirects.some((r) => basename(r.target) === basename(file)) ||
    (!reads.includes(b.prog) && b.argv.some((a) => a.includes(basename(file))));
  if (ctx.before.some(mayWrite)) return null;
  const places = (c.dirs ?? []).map((dir) => placeOf(dir ?? (/^[~/]/.test(file) ? "/" : null), file));
  if (places.includes(null)) return null;
  const files = [...new Set(places)].filter((f) => existsSync(f));
  const pids = files.map((f) => ({ text: readFileSync(f, "utf8").trim(), dyn: false, file: real(f) }));
  const mine = (p) => /^\d+$/.test(p.text) && ctx.roots().some((r) => under(p.file, r));
  return pids.length && pids.every(mine) ? pids : null;
}

function killRule(c, ctx) {
  const args = c.argv.slice(1);
  const targets = [];
  let signalSeen = false;
  let probe = false;
  let rest = false;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (!rest) {
      if (a === "--") {
        rest = true;
        continue;
      }
      if (["-l", "-L", "--list", "--table"].includes(a)) return null;
      if (["-s", "-n", "--signal"].includes(a)) {
        if (args[k + 1] === "0") probe = true;
        signalSeen = true;
        k++;
        continue;
      }
      if (!signalSeen && /^-/.test(a)) {
        signalSeen = true;
        if (/^-(0|SIG0|-signal=0)$/.test(a)) probe = true;
        continue;
      }
    }
    // A script's own value, put in while it runs: there is no number to read, and it is mostly the script's child.
    if (c.inScript && /[$%{]/.test(a)) continue;
    targets.push({ text: a, dyn: c.dyn[k + 1] });
  }
  if (probe) return null;
  if (c.viaXargs) return "kill through xargs can't be checked; kill one literal PID you saved";
  const readable = (t) => typeof t.dyn === "string" && /^(?:\$\(\.\.\.\)|\$\w+|\$\{\w+\})$/.test(t.text);
  const saved = targets.flatMap((t) => (readable(t) && savedPids(t.dyn, c, ctx)) || [t]);
  for (const t of saved) {
    if (t.text.startsWith("%")) continue;
    if (t.dyn || !/^-?\d+$/.test(t.text))
      return `kill needs a literal PID it can check ("${t.text}" isn't one): read your saved PID first, then kill <pid>`;
    const pid = Math.abs(Number(t.text));
    if (pid <= 1) return "kill 0, 1 or -1 signals far more than your own process";
    const cwd = procCwd(pid);
    if (cwd === null) continue;
    if (cwd === "denied") return `process ${pid} belongs to someone else; leave it alone`;
    const roots = ctx.roots();
    if (!roots.some((r) => under(cwd, r)))
      return `process ${pid} runs in ${cwd}, outside every folder you have worked in this run (${roots.length ? roots.join(", ") : "none yet"}); it may be another agent's. Stop only the PIDs you started`;
  }
  return null;
}

function procCwd(pid) {
  try {
    return readlinkSync(`/proc/${pid}/cwd`);
  } catch (err) {
    return err?.code === "EACCES" || err?.code === "EPERM" ? "denied" : null;
  }
}

const real = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
const under = (p, root) => {
  const a = real(p);
  const b = real(root);
  return a === b || a.startsWith(b.endsWith(sep) ? b : b + sep);
};

const RO_PROGS = new Set([
  "cat", "head", "tail", "wc", "ls", "find", "grep", "egrep", "fgrep", "rg", "sed", "awk", "sort", "uniq", "cut",
  "tr", "diff", "cmp", "file", "stat", "jq", "readlink", "realpath", "basename", "dirname", "echo", "printf",
  "test", "[", "[[", "true", "false", "pwd", "du", "tree", "column", "nl", "comm", "od", "xxd", "md5sum",
  "sha1sum", "sha256sum", "date", "which", "type", "cd", "uname", "nproc", "free", "uptime", "ps", "ss", "read",
  "set", "shopt", "export", "local", "shift", "exit", "return", "break", "continue", ":", "for", "case", "select",
  "git", "npm", "brief-board", "node",
]);
const RO_GIT = new Set([
  "show", "diff", "log", "status", "ls-files", "ls-tree", "blame", "rev-parse", "rev-list", "grep", "cat-file",
  "describe", "shortlog", "merge-base", "name-rev", "show-ref", "for-each-ref", "whatchanged", "count-objects",
  "branch", "tag", "config", "remote", "stash", "worktree", "reflog", "--version", "help",
]);
const RO_BOARD = new Set(["show", "list", "guide", "needs", "questions", "runs", "blocked", "sprint", "help", "--help", "-h"]);
const RO_CLI = new Set(["versions", "status", "history", "--list", "--graph", "--check", "--help", "-h"]);
const WRITE_REDIRECT = new Set([">", ">>", ">|", "&>", "&>>", "<>"]);
const HARMLESS_DEVICE = new Set(["/dev/null", "/dev/stdout", "/dev/stderr"]);
const HARMLESS_GIT_KEY =
  /^(?:advice\..+|color\..+|column\..+|core\.(?:abbrev|quotepath|whitespace)|diff\.(?:algorithm|context|interhunkcontext|mnemonicprefix|noprefix|renamelimit|renames)|grep\.(?:linenumber|column|fullname)|i18n\.logoutputencoding|log\.(?:abbrevcommit|date|decorate|follow)|safe\.directory)$/;

const writesFile = (r) =>
  (WRITE_REDIRECT.has(r.op) && r.target !== "/dev/null") ||
  (r.op === ">&" && r.target !== "/dev/null" && !/^(?:\d+-?|-)$/.test(r.target));

function positionals(args, withValue) {
  const out = [];
  for (let k = 0; k < args.length; k++) {
    if (args[k] === "--") return [...out, ...args.slice(k + 1)];
    if (withValue.includes(args[k])) k++;
    else if (args[k] === "-" || !args[k].startsWith("-")) out.push(args[k]);
  }
  return out;
}

const IN_A_FILE = "a program in a file, which this hook can't read; write it in the command";

function awkRule(args) {
  const programs = [];
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (/^(?:-[fEil]|--(?:file|exec|include|load)(?:=|$))/.test(a)) return `awk ${a} runs ${IN_A_FILE}`;
    if (/^(?:-[dop]|--(?:dump-variables|pretty-print|profile)(?:=|$))/.test(a)) return `awk ${a} writes a file`;
    if (a === "-e" || a === "--source") programs.push(args[++k] ?? "");
    else if (/^-e./.test(a)) programs.push(a.slice(2));
    else if (a.startsWith("--source=")) programs.push(a.slice(9));
    else if (["-v", "-F", "--assign", "--field-separator"].includes(a)) k++;
    else if (a === "--" || !/^-./.test(a)) {
      if (!programs.length) programs.push((a === "--" ? args[k + 1] : a) ?? "");
      break;
    }
  }
  return programs.map(awkProgramRule).find(Boolean) ?? null;
}

function awkProgramRule(program) {
  let bare = "";
  let last = "";
  for (let i = 0; i < program.length; ) {
    const c = program[i];
    let j = i + 1;
    if (c === '"' || (c === "/" && (last === "" || "(,{;}!~&|\n".includes(last)))) {
      let inClass = false;
      for (; j < program.length && (program[j] !== c || inClass); j++) {
        if (program[j] === "\\") j++;
        else if (c === "/" && program[j] === "[") inClass = true;
        else if (program[j] === "]") inClass = false;
      }
      j++;
      bare += c + " ".repeat(Math.max(0, Math.min(j, program.length) - i - 2)) + c;
      last = '"';
    } else if (c === "#") {
      while (j < program.length && program[j] !== "\n") j++;
      bare += " ".repeat(j - i);
    } else {
      bare += c;
      if (c === "\n" || c.trim()) last = c;
    }
    i = j;
  }
  if (/\bsystem\s*\(/.test(bare)) return "awk's system() runs a command";
  if (/(?<!\|)\|(?!\|)/.test(bare)) return "awk's | runs a command";
  if (bare.includes("@")) return "awk's @ loads a file or calls a function by name";
  for (const m of bare.matchAll(/\bprintf?\b/g)) {
    let depth = 0;
    for (let i = m.index; i < bare.length; i++) {
      const c = bare[i];
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth <= 0 && (c === ";" || c === "}" || c === "\n")) break;
      else if (depth <= 0 && c === ">") {
        const target = /^>>?\s*"([^"]*)"/.exec(program.slice(i));
        if (!target || !HARMLESS_DEVICE.has(target[1])) return `awk's ${m[0]} > writes a file`;
        break;
      }
    }
  }
  return null;
}

function sedRule(args, dyn) {
  const scripts = [];
  let named = false;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (/^(?:-[a-zA-Z]*f|--file(?:=|$))/.test(a)) return `sed ${a} runs ${IN_A_FILE}`;
    if (/^-[a-zA-Z]*i|^--in-place/.test(a)) return "no sed -i";
    const attached = /^(?:-[nErsuz]*e(?=.)|--expression=)/.exec(a);
    if (attached) scripts.push([a.slice(attached[0].length), dyn[k]]);
    else if (/^-[nErsuz]*e$|^--expression$/.test(a)) scripts.push([args[++k] ?? "", dyn[k]]);
    else if (a === "-l" || a === "--line-length") k++;
    else if (!/^-./.test(a)) {
      if (!scripts.length && !named) scripts.push([a, dyn[k]]);
      named = true;
    }
  }
  for (const [script, dynamic] of scripts) {
    const why = sedScriptRule(dynamic ? script.replace(/\$\(\(?\.\.\.\)\)?|\$\{[^}]*\}|\$\w+/g, "1") : script);
    if (why) return why;
  }
  return null;
}

function sedScriptRule(script) {
  let i = 0;
  const part = (end, isRegex) => {
    while (i < script.length && script[i] !== end) {
      if (script[i] === "\\") i++;
      else if (isRegex && script[i] === "[") {
        i += script[i + 1] === "^" ? 2 : 1;
        if (script[i] === "]") i++;
        while (i < script.length && script[i] !== "]") i += /^\[([:.=]).*?\1\]/.exec(script.slice(i))?.[0].length ?? 1;
      }
      i++;
    }
    i++;
  };
  const rest = (re) => {
    const m = re.exec(script.slice(i));
    i += m[0].length;
    return m[0];
  };
  const file = () => rest(/^[^\n]*/).trim();
  const address = () => {
    if (script[i] === "/" || (script[i] === "\\" && script[i + 1] !== undefined)) {
      if (script[i] === "\\") i++;
      const end = script[i++];
      part(end, true);
      rest(/^[IM]*/);
    } else rest(/^(?:\$|[+~]?\d+(?:~\d+)?)?/);
    rest(/^[ \t]*/);
  };
  while (i < script.length) {
    rest(/^[\s;{}]*/);
    address();
    if (script[i] === ",") {
      i++;
      rest(/^[ \t]*/);
      address();
    }
    rest(/^[ \t!]*/);
    const command = script[i++];
    if (command === "s" || command === "y") {
      const end = script[i++];
      part(end, command === "s");
      part(end, false);
      const flags = command === "s" ? rest(/^[gpiIme\d]*/) : "";
      if (flags.includes("e")) return "sed's s///e runs a command";
      if (script[i] === "w" && !HARMLESS_DEVICE.has((i++, file()))) return "sed's s///w writes a file";
    } else if (command === "w" || command === "W") {
      if (!HARMLESS_DEVICE.has(file())) return `sed's ${command} command writes a file`;
    } else if (command === "e") return "sed's e command runs a command";
    else if ("aic".includes(command ?? " ")) rest(/^(?:[^\n\\]|\\[\s\S]?)*/);
    else if ("rR".includes(command ?? " ")) file();
    else if ("btTv:".includes(command ?? " ")) rest(/^[ \t]*[^\s;}]*/);
    else if ("lLqQ".includes(command ?? " ")) rest(/^[ \t]*\d*/);
    else if (command !== undefined && !"{}=dDgGhHnNpPxzF#".includes(command)) return null;
    if (command === "#") file();
  }
  return null;
}

function boardRule(args) {
  let verb;
  for (let k = 0; k < args.length && verb === undefined; k++) {
    if (args[k] === "--author" || args[k] === "-m") k++;
    else if (!args[k].startsWith("-") || RO_BOARD.has(args[k])) verb = args[k];
  }
  if (!RO_BOARD.has(verb)) return `read only: brief-board ${verb ?? ""} changes the board; only show, list, guide, needs, questions, runs, blocked and sprint`;
  if (verb === "sprint" && args.includes("start")) return "read only: never brief-board sprint start";
  return null;
}

function readOnlyRule(c, ctx) {
  for (const r of c.redirects)
    if (writesFile(r))
      return `read only: no redirect into a file (${r.op} ${r.target})`;
  const { prog, argv } = c;
  if (!prog) return null;
  if (!RO_PROGS.has(prog)) return `read only: "${prog}" is not on this agent's list of read-only commands`;
  const args = argv.slice(1);
  if (prog === "find" && args.some((a) => /^-(delete|exec|execdir|ok|okdir|fprint0?|fprintf|fls)$/.test(a)))
    return "read only: find may not delete or run commands";
  if (prog === "awk" || prog === "sed") {
    const why = prog === "awk" ? awkRule(args) : sedRule(args, c.dyn.slice(1));
    return why && `read only: ${why}`;
  }
  if (prog === "uniq" && positionals(args, ["-f", "-s", "-w", "--skip-fields", "--skip-chars", "--check-chars"]).length > 1)
    return "read only: uniq writes its second file";
  if (prog === "xxd" && positionals(args, ["-c", "-g", "-l", "-n", "-o", "-R", "-s"]).length > 1)
    return "read only: xxd writes its second file";
  if (prog === "tree" && args.some((a) => /^-[a-zA-Z]*o/.test(a))) return "read only: tree -o writes a file";
  if (prog === "rg" && args.some((a) => /^--(?:pre|hostname-bin)(?:=|$)/.test(a)))
    return `read only: rg ${args.find((a) => /^--(?:pre|hostname-bin)/.test(a)).split("=")[0]} runs a command`;
  if (prog === "sort" && args.some((a) => a === "-o" || a.startsWith("--output")))
    return "read only: no sort -o";
  if (prog === "git") return gitReadOnly(argv);
  if (prog === "npm") {
    const verb = args.find((a) => !a.startsWith("-"));
    if (args.includes("--version") || args.includes("-v")) return null;
    if (!["ls", "list", "view", "info", "show", "outdated", "audit", "explain", "why", "help"].includes(verb))
      return `read only: npm ${verb ?? ""} isn't a read-only npm command`;
    if (verb === "audit" && args.some((a) => /^(?:--)?fix(?:=|$)/.test(a))) return "read only: no npm audit fix";
    return null;
  }
  if (prog === "brief-board") return boardRule(args);
  if (prog === "node") {
    if (args.length === 1 && (args[0] === "--version" || args[0] === "-v")) return null;
    if (ctx.mode !== "owner-steps") return "read only: no node scripts";
    if (basename(args[0] ?? "") !== "cli.ts") return "read only: node runs only vps-deploy's cli.ts, with a read-only verb";
    const verb = args[1];
    if (RO_CLI.has(verb)) return null;
    if ((verb === "lock" || verb === "maintenance") && args.length === 2) return null;
    return `read only: node cli.ts ${verb ?? ""} isn't a read-only verb (versions, status, history, --list, --graph, --check, lock, maintenance)`;
  }
  return null;
}

function gitSettingRule(globals) {
  for (let k = 0; k < globals.length; k++) {
    const a = globals[k];
    if (/^--(?:config-env|exec-path=)/.test(a)) return `git ${a.split("=")[0]} can make git run a program`;
    if (a !== "-c") continue;
    const [key, value = ""] = (globals[k + 1] ?? "").split(/=(.*)/s);
    const pager = key.toLowerCase() === "core.pager" && ["", "cat", "less", "more"].includes(value);
    if (!pager && !HARMLESS_GIT_KEY.test(key.toLowerCase())) return `git -c ${key} isn't on the short list of harmless settings`;
    k++;
  }
  return null;
}

function gitReadOnly(argv) {
  const { sub, rest, globals } = gitSub(argv);
  const setting = gitSettingRule(globals);
  if (setting) return `read only: ${setting}`;
  if (!RO_GIT.has(sub)) return `read only: git ${sub} isn't a read-only git command`;
  const flags = rest.includes("--") ? rest.slice(0, rest.indexOf("--")) : rest;
  if (sub === "grep" && flags.some((a) => /^-[a-zA-Z]*O|^--open-files-in-pager/.test(a)))
    return "read only: git grep -O opens the files in a program";
  if (rest.some((a) => a.startsWith("--output"))) return "read only: no git --output";
  const positional = (valueFlags) => {
    const out = [];
    for (let k = 0; k < rest.length; k++) {
      if (valueFlags.includes(rest[k])) k++;
      else if (!rest[k].startsWith("-")) out.push(rest[k]);
    }
    return out;
  };
  if (sub === "branch" || sub === "tag") {
    const writes = ["-d", "-D", "--delete", "-m", "-M", "--move", "-c", "-C", "--copy", "-f", "--force", "-u", "--unset-upstream", "--edit-description", "-a", "-s", "--annotate", "--sign", "-F", "-t", "--track"];
    if (rest.some((a) => writes.includes(a) || a.startsWith("--set-upstream-to")))
      return `read only: git ${sub} may only list`;
    const listing = rest.includes("--list") || rest.includes("-l");
    if (!listing && positional(["--contains", "--no-contains", "--merged", "--no-merged", "--points-at", "--sort", "--format"]).length)
      return `read only: git ${sub} <name> creates one; add --list to list`;
  }
  if (sub === "config" && !rest.some((a) => ["--get", "--get-all", "--get-regexp", "--list", "-l"].includes(a)))
    return "read only: git config only with --get, --get-all, --get-regexp or --list";
  if (sub === "remote" && ![undefined, "show", "get-url"].includes(positional([])[0]))
    return "read only: git remote only lists";
  if (sub === "stash" && !["list", "show"].includes(rest[0])) return "read only: git stash list or show only";
  if (sub === "worktree" && rest[0] !== "list") return "read only: git worktree list only";
  if (sub === "reflog" && rest[0] && !rest[0].startsWith("-") && rest[0] !== "show") return "read only: git reflog show only";
  return null;
}


function stateFile(event, kind = "roots") {
  const dir = process.env.AGENT_GUARD_STATE || join(tmpdir(), "agent-guard");
  const key = String(event.agent_id || event.session_id || "main").replace(/[^\w.-]/g, "_");
  return join(dir, `${key}.${kind}`);
}

function gitTop(dir) {
  let d = resolve(dir);
  for (;;) {
    if (existsSync(join(d, ".git"))) return d;
    const parent = dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

function wideOrAbove(d) {
  return [homedir(), tmpdir()].map(real).some((wide) => d === wide || wide.startsWith(d.endsWith(sep) ? d : d + sep));
}

function tooBroad(dir) {
  const d = real(dir);
  if (wideOrAbove(d)) return true;
  if ([homedir(), tmpdir()].map(real).includes(dirname(d))) return true;
  try {
    return readdirSync(d, { withFileTypes: true }).some((e) => e.isDirectory() && existsSync(join(d, e.name, ".git")));
  } catch {
    return false;
  }
}

function rootFor(dir) {
  const top = gitTop(dir);
  if (top) return wideOrAbove(real(top)) ? null : top;
  return tooBroad(dir) ? null : resolve(dir);
}

function placeOf(here, word) {
  if (here === null) return null;
  const target = fromHome(word).replace(/^~(?=\/|$)/, homedir());
  return target.includes("$") ? null : resolve(here, target);
}

function rootsTouched(event, commands) {
  const found = [];
  let here = event.cwd || process.cwd();
  const dirs = [here];
  const entered = [];
  for (const c of commands) {
    const { prog, argv, shells = [] } = c;
    const args = argv.slice(1);
    let same = 0;
    while (same < entered.length && entered[same].shell === shells[same]) same++;
    if (same < entered.length) {
      here = entered[same].here;
      dirs.length = entered[same].known;
      entered.length = same;
    }
    for (const shell of shells.slice(same)) entered.push({ shell, here, known: dirs.length });
    c.dirs = c.inside ? [null] : [...new Set(dirs)];
    if (c.inside) continue;
    if (prog === "cd" || prog === "pushd") {
      const place = placeOf(here, args.find((a) => !a.startsWith("-")) ?? "~");
      dirs.push(place);
      if (place !== null) {
        here = place;
        found.push(here);
      }
    }
    if (prog === "git") {
      const at = [];
      for (let k = 1; k < argv.length - 1 && argv[k].startsWith("-"); k += ["-C", "-c"].includes(argv[k]) ? 2 : 1)
        if (argv[k] === "-C") at.push(placeOf(at.at(-1) ?? here, argv[k + 1]));
      if (at.length) c.dirs = [at.at(-1)];
      found.push(...at.filter((dir) => dir !== null));
    }
    if (["npm", "pnpm", "yarn"].includes(prog)) {
      for (let k = 1; k < argv.length - 1; k++) if (argv[k] === "--prefix" || argv[k] === "-C") found.push(resolve(here, argv[k + 1]));
    }
    if (prog === "mkdir") for (const a of args) if (!a.startsWith("-")) found.push(resolve(here, a));
  }
  return found;
}

function remember(event, dirs) {
  keep(event, "roots", [...new Set(dirs.map(rootFor).filter(Boolean))]);
}

function keep(event, kind, lines) {
  if (!lines.length) return;
  const file = stateFile(event, kind);
  try {
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(file, lines.map((line) => `${line}\n`).join(""));
  } catch {}
}

function recalled(event, kind = "roots") {
  try {
    return [...new Set(readFileSync(stateFile(event, kind), "utf8").split("\n").filter(Boolean))];
  } catch {
    return [];
  }
}


export const CAPTURE_MARKER = ".screen-capturer-out";

function captureWriteRule(file, cwd) {
  const target = resolve(cwd || process.cwd(), file);
  let marked = null;
  let d = dirname(target);
  for (;;) {
    if (existsSync(join(d, ".git"))) return `the capturer writes nothing inside a git checkout (${d})`;
    if (!marked && existsSync(join(d, CAPTURE_MARKER))) marked = d;
    const parent = dirname(d);
    if (parent === d) break;
    d = parent;
  }
  if (!marked)
    return `write only inside the output or scratch folder the caller named; it is marked with a ${CAPTURE_MARKER} file (${target} isn't)`;
  return null;
}


const MODES = new Set(["builder", "capturer", "writer", "audit", "owner-steps"]);
const READ_ONLY = new Set(["audit", "owner-steps"]);

function landsAt(path) {
  const rest = [];
  for (let d = path; ; d = dirname(d)) {
    if (lstatSync(d, { throwIfNoEntry: false })) {
      try {
        return join(realpathSync(d), ...rest);
      } catch {
        return null;
      }
    }
    if (dirname(d) === d) return null;
    rest.unshift(basename(d));
  }
}

const DRAFTS_MARKER = ".brief-writer-out";

function writerWriteRule(file, cwd) {
  const only = `this agent writes only under the corpus/ folder of a git checkout, or inside a folder that holds a ${DRAFTS_MARKER} file and lies in no git checkout`;
  if (file.split(/[\\/]/).includes("..")) return `${only}; give the path without ".."`;
  const target = landsAt(resolve(cwd || process.cwd(), file));
  if (!target) return `${only} (${file} isn't there)`;
  if (basename(target) === DRAFTS_MARKER) return `the caller makes the ${DRAFTS_MARKER} file, never a writer; ${only}`;
  const top = gitTop(dirname(target));
  if (top) return target.startsWith(join(top, "corpus") + sep) ? null : `${only} (${target} lies in the git checkout ${top}, outside its corpus/)`;
  for (let d = dirname(target); ; d = dirname(d)) {
    if (existsSync(join(d, DRAFTS_MARKER))) return null;
    if (dirname(d) === d) return `${only} (${target} isn't there)`;
  }
}

const STOP_EVENTS = new Set(["SubagentStop", "Stop"]);
const REPORT_KEYS = ["Status", "Commits", "Checks"];

function transcriptOf(path) {
  const commands = [];
  let handback = "";
  if (typeof path !== "string" || !path) return { commands, handback };
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { commands, handback };
  }
  for (const line of text.split("\n")) {
    if (!line.includes('"tool_use"')) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const content = entry?.message?.content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part?.type !== "tool_use") continue;
      if (part.name === "Bash" && typeof part.input?.command === "string") commands.push(part.input.command);
      if (part.name === "SubagentHandback") handback = String(part.input?.message ?? "");
    }
  }
  return { commands, handback };
}

function briefsDoneOnDisk(command, cwd) {
  if (typeof cwd !== "string" || !cwd) return [];
  const cd = /(?:^|[\n;&|])\s*cd\s+("[^"]*"|'[^']*'|[^\s;&|]+)[\s\S]*\bbrief-board\b/.exec(command);
  const folder = cd ? placeOf(cwd, cd[1].replace(/^(["'])(.*)\1$/, "$2")) : cwd;
  const top = folder && gitTop(folder);
  if (!top) return [];
  try {
    return readdirSync(join(top, "corpus", "briefs", "done")).flatMap((name) => /^(\d+)-.*\.md$/.exec(name)?.[1] ?? []).map(Number);
  } catch {
    return [];
  }
}

export function stopRule(event) {
  if (event.stop_hook_active) return null;
  const { commands, handback } = transcriptOf(event.agent_transcript_path ?? event.transcript_path);
  const report = `${handback}\n${event.last_assistant_message ?? ""}`;
  if (!report.trim()) return null;
  const missing = REPORT_KEYS.filter((k) => !new RegExp(`\\b${k}\\**\\s*:`, "i").test(report));
  if (missing.length)
    return `your report has no ${missing.join(", ")} line; end with the fixed shape from "Your report" (Status, Commits, Checks, Board, Deviations, Handoff for dependents)`;
  const statuses = [...report.matchAll(/\bstatus\**\s*:\**\s*`?([A-Z_]+)/gi)].map((m) => m[1].toUpperCase());
  if (statuses.some((s) => s === "BLOCKED" || s === "NEEDS_CONTEXT")) return null;
  const onBoard = commands.some((c) => /\bbrief-board\b[^\n]*\bstart\b/.test(c));
  const aPart = /\bpart \d+ of \d+\b/i.test(report);
  if (!onBoard || aPart) return null;
  const numbers = (c, re) => [...c.matchAll(re)].map((m) => Number(m[1]));
  const starts = commands.flatMap((c) => numbers(c, /\bbrief-board\b[^\n;&|]*?\bstart\s+(\d+)/g).map((n) => [n, c]));
  const started = new Set(starts.map(([n]) => n));
  const doneMoves = commands.filter((c) => /briefs\/done\//.test(c));
  const closed = new Set(
    doneMoves.flatMap((c) => [...numbers(c, /briefs\/done\/(\d+)-/g), ...numbers(c, /briefs\/todo\/(\d+)-/g)]),
  );
  for (const [n, command] of starts) if (briefsDoneOnDisk(command, event.cwd).includes(n)) closed.add(n);
  const open = [...started].filter((n) => !closed.has(n));
  if (started.size ? open.length : !doneMoves.length)
    return `the closeout is missing${open.length ? ` for brief ${open.join(", ")}` : ""}: move the brief to done/ with its outcome note, add the log.md entry, make the closeout commit, then report`;
  return null;
}

export function decide(mode, event) {
  if (!MODES.has(mode)) return null;
  if (STOP_EVENTS.has(event.hook_event_name)) return mode === "builder" ? stopRule(event) : null;
  const tool = event.tool_name;
  const input = event.tool_input ?? {};
  const acts = !READ_ONLY.has(mode);

  if (["Read", "Edit", "Write", "MultiEdit", "NotebookEdit", "Grep"].includes(tool)) {
    for (const p of [input.file_path, input.notebook_path, input.path, input.glob]) if (isEnvPath(p)) return NO_ENV;
  }
  if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
    const file = input.file_path ?? input.notebook_path;
    if (!acts) return "read only: this agent edits nothing";
    const why =
      file && mode === "capturer"
        ? captureWriteRule(file, event.cwd)
        : file && mode === "writer"
          ? writerWriteRule(file, event.cwd)
          : null;
    if (why) return why;
    if (file) remember(event, [dirname(resolve(event.cwd || process.cwd(), file))]);
    return null;
  }
  if (tool !== "Bash") return null;

  const command = String(input.command ?? "");
  let commands;
  try {
    commands = commandsOf(command);
  } catch {
    return acts ? null : "read only: the command couldn't be read; split it into simpler commands";
  }
  if (acts)
    commands = commands.flatMap((c) => {
      try {
        return withInlineScripts(c);
      } catch {
        return [c];
      }
    });
  for (const c of commands) {
    if (c.namesEnv || namedEnvFile(c.argv) || c.redirects.some((r) => !["<<", "<<-", "<<<"].includes(r.op) && isEnvPath(r.target)))
      return NO_ENV;
  }
  if (acts) remember(event, rootsTouched(event, commands));
  const started = [];
  const containers = () => new Set([...recalled(event, "containers"), ...started]);
  const ctx = { mode, roots: () => recalled(event), containers, before: [] };
  for (const c of commands) {
    if (c.unreadable) return `this hook can't read what is piped into ${c.prog}; run those commands themselves`;
    const why = acts ? builderRule(c, ctx) : readOnlyRule(c, ctx);
    if (why) return why;
    const name = acts ? containerStarted(c) : null;
    if (name) started.push(name);
    ctx.before.push(c);
  }
  keep(event, "containers", started);
  return null;
}

function callLimits() {
  const own = (process.env.AGENT_GUARD_CALLS ?? "").split(",").map(Number);
  return own.every((n) => Number.isInteger(n) && n > 0) ? own : [90, 130];
}

export function countCall(event) {
  keep(event, "calls", ["."]);
  try {
    return statSync(stateFile(event, "calls")).size / 2;
  } catch {
    return 0;
  }
}

export function lengthNote(event, calls) {
  const due = callLimits().filter((limit) => calls >= limit);
  const isNew = (limit) => {
    try {
      writeFileSync(stateFile(event, `told-${limit}`), "", { flag: "wx" });
      return true;
    } catch {
      return false;
    }
  };
  if (!due.filter(isNew).length) return null;
  return (
    `${calls} calls so far in this run, and each one reads the whole conversation again. ` +
    "If only the closeout is left, go on. If more than the current step is left, finish the step, commit, " +
    'write the hand-off note ("A part of a brief") and report "part 1 of 2" with the steps that are left.'
  );
}

async function main() {
  const mode = process.argv[2];
  let text = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) text += chunk;
  let event;
  try {
    event = JSON.parse(text);
  } catch {
    return 0;
  }
  if (!event || typeof event !== "object") return 0;
  const calls = mode === "builder" && !STOP_EVENTS.has(event.hook_event_name) ? countCall(event) : 0;
  const why = decide(mode, event);
  if (!why) {
    const additionalContext = calls ? lengthNote(event, calls) : null;
    if (additionalContext)
      console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext } }));
    return 0;
  }
  const verb = STOP_EVENTS.has(event.hook_event_name) ? "not finished" : "blocked";
  process.stderr.write(`agent-guard (${mode}): ${verb}. ${why}.\n`);
  return 2;
}

if (process.argv[1] && basename(process.argv[1]) === "agent-guard.mjs") process.exitCode = await main();
