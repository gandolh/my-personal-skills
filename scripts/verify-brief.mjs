#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const USAGE =
  'usage: node scripts/verify-brief.mjs <repo> <base> [--gate "<cmd>"]... [--untouched <glob>]... [--flaky <file>] [--no-audit] [--log <dir>]';

function parseArgs(argv) {
  const opts = { gates: [], untouched: [], flaky: null, audit: true, log: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === "--gate") opts.gates.push(value());
    else if (a === "--untouched") opts.untouched.push(value());
    else if (a === "--flaky") opts.flaky = value();
    else if (a === "--log") opts.log = value();
    else if (a === "--no-audit") opts.audit = false;
    else if (a === "-h" || a === "--help") throw new Error("help");
    else if (a.startsWith("--")) throw new Error(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  if (opts.positional.length !== 2) throw new Error("needs <repo> and <base>");
  const brace = opts.untouched.find((g) => /[{}]/.test(g));
  if (brace) throw new Error(`--untouched ${brace}: a brace matches nothing here; pass two patterns, one --untouched each`);
  return opts;
}

const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");

export function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      i++;
      if (glob[i + 1] === "/") {
        i++;
        re += "(?:.*/)?";
      } else re += ".*";
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  if (glob.endsWith("/")) re += ".*";
  return new RegExp(`^${re}(?:/.*)?$`);
}

export function denyPatterns(env = process.env, user = safeUser()) {
  const pats = [
    { name: "home path", re: /\/home\/[a-z_][\w.-]*\//i },
    { name: "home path", re: /\/Users\/[A-Za-z][\w.-]*\//i },
    { name: "home path", re: /[A-Za-z]:\\Users\\/i },
    { name: "WSL mount", re: /\/mnt\/[a-z]\//i },
    { name: "projects path", re: /~\/projects\b/ },
  ];
  const words = (env.VERIFY_BRIEF_DENY ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  if (user && user.length >= 3 && !["root", "node", "user", "runner"].includes(user)) words.push(user);
  for (const w of words) {
    pats.push({ name: "denied word", re: new RegExp(`(^|[^A-Za-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9])`, "i") });
  }
  return pats;
}

function safeUser() {
  try {
    return userInfo().username;
  } catch {
    return "";
  }
}

export function failingTestFiles(output) {
  const files = new Set();
  const text = stripAnsi(output);
  const ext = String.raw`[\w./@-]+\.(?:test|spec)\.[cm]?[jt]sx?|[\w./@-]+\.test\.mjs|[\w./@-]+-spec\.[cm]?[jt]sx?`;
  for (const m of text.matchAll(new RegExp(String.raw`(?:^|\n)\s*(?:FAIL|×|✗|❯)\s+(${ext})`, "g"))) files.add(m[1]);
  for (const m of text.matchAll(new RegExp(String.raw`(?:^|\n)\s*not ok \d+ - (${ext})`, "g"))) files.add(m[1]);
  return [...files];
}

const OTHER_FAILURE = /\bUnhandled (?:Errors?|Rejections?)\b|\bcoverage\b[^\n]*\bdoes not meet\b/i;

export function beyondFlaky(output, isListed, readLog = () => "") {
  const text = stripAnsi(output);
  const head = /^check: (.+)\. Full output: (\S+)$/m.exec(text);
  if (!head) return "its steps can't be read";
  const [table, ...tails] = text.slice(head.index).split(/^--- (?=.+ failed with exit \d+\. Its last lines:$)/m);
  const reported = new Map([...table.matchAll(/^(ok  |FAIL) (.+) \([\d.]+ s\)$/gm)].map((m) => [m[2], m[1] === "ok  "]));
  const log = stripAnsi(readLog(head[2]));
  let failedSteps = 0;
  for (const step of head[1].split(/, then | \+ /)) {
    if (!reported.has(step)) return `${step} was not reported`;
    if (reported.get(step)) continue;
    failedSteps++;
    const full = log.split(/^===== npm run /m).find((part) => part.startsWith(`${step}\n`));
    const own = full ?? tails.find((part) => part.startsWith(`${step} failed with exit `)) ?? "";
    const files = failingTestFiles(own);
    if (!files.length || OTHER_FAILURE.test(own)) return `${step} failed`;
    const unlisted = files.filter((f) => !isListed(f));
    if (unlisted.length) return `failing: ${unlisted.slice(0, 3).join(", ")}`;
  }
  return failedSteps ? null : "its steps can't be read";
}

const TEST_NAME = /(?:\.(?:test|spec)|-spec)\.[^/]+$/;
const TEST_DIR = /(?:^|\/)(?:test|tests|__tests__)\/(?:.*\/)?[^/]+\.(?:js|mjs|cjs|jsx|ts|tsx)$/;

export function isTestFile(path) {
  return TEST_NAME.test(basename(path)) || TEST_DIR.test(path);
}

const QUOTED = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/y;
const TEMPLATE_PART = /[`}](?:[^`\\$]|\\[\s\S]|\$(?!\{))*(?:`|\$\{)/y;
const REGEX = /\/(?![*/])(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y;
const COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//y;
const WORD = /[\w$]+/y;
// After these a slash opens a regular expression; after a name, a number or a `)` it divides. `<` and `}` are left
// out: in JSX they stand before the slash of a closing tag or of text.
const BEFORE_REGEX = new Set([
  "",
  "=>",
  ..."(,=:[!&|?{;+-*%~^",
  ..."return typeof case in of delete void throw new else do yield await instanceof".split(" "),
]);

export function blankCode(text) {
  const out = text.split("");
  const open = []; // the braces open inside each `${` we are in
  let last = "";
  let i = 0;
  const at = (re) => {
    re.lastIndex = i;
    return re.exec(text)?.[0];
  };
  const blank = (found) => {
    for (const end = i + found.length; i < end; i++) if (out[i] !== "\n") out[i] = " ";
  };
  while (i < text.length) {
    const c = text[i];
    const comment = c === "/" && at(COMMENT);
    if (comment) {
      blank(comment);
      continue;
    }
    if (c === "`" || (c === "}" && open.at(-1) === 0)) {
      const part = at(TEMPLATE_PART);
      if (part) {
        if (c === "}") open.pop();
        const goesOn = part.endsWith("${");
        if (goesOn) open.push(0);
        last = goesOn ? "(" : "a";
        blank(part);
        continue;
      }
    }
    // A quote stuck to a word is the apostrophe of a text, as in JSX: `it's`.
    const apostrophe = c === "'" && /\w/.test(text[i - 1] ?? "") && !BEFORE_REGEX.has(last);
    const quoted = c === '"' || (c === "'" && !apostrophe);
    const literal = quoted ? at(QUOTED) : c === "/" && BEFORE_REGEX.has(last) ? at(REGEX) : undefined;
    if (literal) {
      blank(literal);
      last = "a";
      continue;
    }
    const word = at(WORD);
    if (word) {
      last = word;
      i += word.length;
      continue;
    }
    if (open.length && c === "{") open[open.length - 1]++;
    if (open.length && c === "}") open[open.length - 1]--;
    if (!/\s/.test(c)) last = c === ">" && text[i - 1] === "=" ? "=>" : c;
    i++;
  }
  return out.join("");
}

const count = (text, re) => (text.match(re) ?? []).length;

const TEST_OBJECTS = new Set(["it", "test", "describe", "suite", "t", "ctx", "context"]);
const TITLE = /^\s*["'`]/;
const TITLE_HELD_IN_A_NAME = /^\s*[\w$.]+\s*,\s*(?:async\b|function\b|\(|\{)/;

function receiverAt(code, dot) {
  let i = dot;
  const names = [];
  const back = () => {
    while (i > 0 && /[\s?]/.test(code[i - 1])) i--;
  };
  for (;;) {
    back();
    while (code[i - 1] === ")") {
      let depth = 0;
      do {
        i--;
        if (code[i] === ")") depth++;
        else if (code[i] === "(") depth--;
      } while (i > 0 && depth);
      back();
    }
    const end = i;
    while (i > 0 && /[\w$]/.test(code[i - 1])) i--;
    if (i === end) return null;
    names.unshift(code.slice(i, end));
    back();
    if (code[i - 1] !== ".") return names;
    i--;
  }
}

// An object nobody can name counts as a test's: a false alarm costs a look, a miss hides a lost test.
function skipsATest(code, text, m) {
  const names = receiverAt(code, m.index);
  if (!names) return true;
  if (names[0] === "this") return names.length === 1;
  return TEST_OBJECTS.has(names[0]) || TITLE.test(text.slice(m.index + m[0].length));
}

// test.fail() and test.fail(condition, "why") are notes on a test; with a title it is a test.
function isCase(text, m) {
  if (!/\.fail\b/.test(m[0])) return true;
  const args = text.slice(m.index + m[0].length);
  return TITLE.test(args) || TITLE_HELD_IN_A_NAME.test(args);
}

export function countTests(text) {
  const code = blankCode(text);
  const matches = (re) => [...code.matchAll(re)];
  return {
    cases: matches(/(?<![\w.$])(?:it|test)(?:\.(?!skip\b|todo\b)\w+)*\s*\(/g).filter((m) => isCase(text, m)).length,
    assertions: count(code, /(?<![\w.$])(?:expect|assert)(?:\.\w+)*\s*\(/g),
    skips:
      matches(/\.(?:skip|todo)\s*\(/g).filter((m) => skipsATest(code, text, m)).length +
      count(code, /(?<![\w.$])x(?:it|test|describe)\s*\(|(?<![\w.$])(?:skip|todo)\s*:(?!\s*false\b)/g),
    exits: count(code, /(?<![\w.$])process\.exit\s*\(\s*0?\s*\)/g),
  };
}

export function testNet(entries, show) {
  const losses = [];
  const total = { files: 0, before: { cases: 0, assertions: 0 }, after: { cases: 0, assertions: 0 } };
  const none = { cases: 0, assertions: 0, skips: 0, exits: 0 };
  for (const e of entries) {
    const [status, ...paths] = e.split("\t");
    const from = paths[0];
    const to = paths[paths.length - 1];
    if (!from || !(isTestFile(from) || isTestFile(to))) continue;
    total.files++;
    const kind = status[0];
    const before = kind === "A" ? none : countTests(show("base", from));
    const after = kind === "D" ? none : countTests(show("head", to));
    total.before.cases += before.cases;
    total.before.assertions += before.assertions;
    total.after.cases += after.cases;
    total.after.assertions += after.assertions;
    if (kind === "D") {
      losses.push(`${from} deleted`);
      continue;
    }
    if (after.cases < before.cases) losses.push(`${to} cases ${before.cases} -> ${after.cases}`);
    if (after.assertions < before.assertions) losses.push(`${to} assertions ${before.assertions} -> ${after.assertions}`);
    if (after.skips > before.skips) losses.push(`${to} +${after.skips - before.skips} skip`);
    if (after.exits > before.exits) losses.push(`${to} +${after.exits - before.exits} early exit`);
  }
  if (!total.files) return { status: "skip", note: "no test file changed" };
  if (losses.length) {
    return { status: 1, note: `lost: ${losses.slice(0, 3).join("; ")}${losses.length > 3 ? "; ..." : ""}` };
  }
  const { before: b, after: a } = total;
  return {
    status: 0,
    note: `held: ${total.files} file${total.files === 1 ? "" : "s"}; cases ${b.cases} -> ${a.cases}, assertions ${b.assertions} -> ${a.assertions}`,
  };
}

const CODE_FILE = /\.(?:[cm]?[jt]sx?|py|rs|go|rb|java|kt|swift|cs|php|svelte|vue|astro)$/;
const CONFIG_FILE = /(?:^|\/)[^/]*\.config\.[cm]?[jt]s$/;
const SCAN_RULES = [
  {
    name: "suppression",
    re: /eslint-disable|oxlint-disable|biome-ignore|@ts-(?:ignore|expect-error|nocheck)|(?:istanbul|c8|v8) ignore|nosemgrep|gitleaks:allow|Stryker disable|#\s*noqa|#\s*type:\s*ignore/,
  },
  { name: "empty catch", re: /catch\s*(?:\([^)]*\))?\s*\{\s*\}/ },
  { name: "placeholder", re: /[Nn]ot implemented|unimplemented!\(|todo!\(|NotImplementedError|\b(?:TODO|FIXME)\b/ },
  {
    name: "env sniffing",
    re: /NODE_ENV\s*[!=]==?\s*["'`]test|process\.env\.(?:CI|VITEST|JEST_WORKER_ID|NODE_TEST_CONTEXT)\b|import\.meta\.env\.VITEST\b/,
    skip: (file) => isTestFile(file) || CONFIG_FILE.test(file),
  },
];
const STRICT = /\.(?:toBe|toEqual|toStrictEqual|toHaveLength|strictEqual|deepStrictEqual|deepEqual|equal)\s*\(/;
const LOOSE =
  /\.(?:toBeGreaterThan|toBeGreaterThanOrEqual|toBeLessThan|toBeLessThanOrEqual|toBeTruthy|toBeFalsy|toBeDefined|toBeTypeOf|toContain|toMatch|toMatchObject|ok)\s*\(|expect\.(?:any|anything)\s*\(/;
const timeoutOf = (l) => {
  const m = /timeout\D{0,20}?(\d[\d_]*)/i.exec(l);
  return m ? Number(m[1].replace(/_/g, "")) : null;
};

export function acceptanceOf(text) {
  const m = /^##\s+Acceptance\b[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m.exec(text);
  return m ? m[1].replace(/\[[ xX]\]/g, "[ ]").replace(/\s+/g, " ").trim() : "";
}

export function gateScan(diff, entries, show) {
  const hits = [];
  let file = "";
  let lineNo = 0;
  let hunk = { removed: [], added: [] };
  const closeHunk = () => {
    if (isTestFile(file)) {
      const looser = hunk.removed.some((l) => STRICT.test(l.text)) && hunk.added.find((l) => LOOSE.test(l.text) && !STRICT.test(l.text));
      if (looser) hits.push(`${file}:${looser.no} looser assertion`);
    }
    const before = hunk.removed.map((l) => timeoutOf(l.text)).filter((n) => n !== null);
    const raised = hunk.added.find((l) => {
      const n = timeoutOf(l.text);
      return n !== null && before.length && n > Math.max(...before);
    });
    if (raised) hits.push(`${file}:${raised.no} timeout raised`);
    hunk = { removed: [], added: [] };
  };
  for (const l of diff.split("\n")) {
    if (l.startsWith("diff --git")) {
      closeHunk();
      file = "";
    } else if (l.startsWith("+++ ")) file = l.replace(/^\+\+\+ (b\/)?/, "");
    else if (l.startsWith("--- ")) continue;
    else if (l.startsWith("@@")) {
      closeHunk();
      lineNo = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    } else if (l.startsWith("-")) hunk.removed.push({ text: l.slice(1) });
    else if (l.startsWith("+")) {
      const text = l.slice(1);
      hunk.added.push({ text, no: lineNo });
      if (CODE_FILE.test(file)) {
        const rule = SCAN_RULES.find((r) => r.re.test(text) && !r.skip?.(file));
        if (rule) hits.push(`${file}:${lineNo} ${rule.name}`);
      }
      lineNo++;
    }
  }
  closeHunk();
  const paths = new Set(entries.flatMap((e) => e.split("\t").slice(1)));
  for (const e of entries) {
    const [status, ...ps] = e.split("\t");
    const from = ps[0];
    const to = ps[ps.length - 1];
    if (/\.snap$/.test(to) && status[0] !== "D") {
      const test = to.replace(/(?:^|\/)__snapshots__\//, (m) => (m.startsWith("/") ? "/" : "")).replace(/\.snap$/, "");
      if (!paths.has(test)) hits.push(`${to} snapshot changed, ${test} not`);
    }
    if (/(?:^|\/)corpus\/briefs\/.+\.md$/.test(to) && (status[0] === "M" || status[0] === "R")) {
      const was = acceptanceOf(show("base", from));
      const now = acceptanceOf(show("head", to));
      if (was && now !== was) hits.push(`${to} Acceptance edited`);
    }
  }
  return hits;
}

export function ranZeroTests(output) {
  return /No test files found|No tests found|^#\s*tests\s+0\s*$|Tests:\s+0 total|\b0 passing\b|Running 0 tests|Tests\s+no tests/m.test(stripAnsi(output));
}

export function readFlakyList(file) {
  if (!file || !existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [path, command] = l.split(/\s+::\s+/);
      return { path: path.trim(), command: command?.trim() || null };
    });
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message === "help" ? USAGE : `${err.message}\n${USAGE}`);
    return 2;
  }
  const repo = resolve(opts.positional[0]);
  const base = opts.positional[1];
  const logDir = opts.log ? resolve(opts.log) : mkdtempSync(join(tmpdir(), `verify-brief-${basename(repo)}-`));
  mkdirSync(logDir, { recursive: true });

  const run = (name, cmd, cwd = repo) => {
    const r = spawnSync("bash", ["-c", cmd], {
      cwd,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      env: { ...process.env, FORCE_COLOR: "0", CI: process.env.CI ?? "1" },
    });
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    writeFileSync(join(logDir, `${name.replace(/[^\w.-]+/g, "_")}.log`), `$ ${cmd}\n${out}`);
    return { code: r.status ?? 1, out, stdout: r.stdout ?? "" };
  };
  const git = (args) => {
    const r = spawnSync("git", args, { cwd: repo, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
    return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
  };

  if (!existsSync(repo) || git(["rev-parse", "--git-dir"]).code !== 0) {
    console.error(`not a git checkout: ${repo}`);
    return 2;
  }
  if (git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`]).code !== 0) {
    console.error(`unknown base: ${base}`);
    return 2;
  }

  let failed = false;
  const line = (status, name, note = "") => {
    if (status !== 0 && status !== "skip" && status !== "note") failed = true;
    console.log(`${String(status).padStart(4)}  ${name.padEnd(14)} ${note}`.trimEnd());
  };

  const pkgFile = join(repo, "package.json");
  const pkg = existsSync(pkgFile) ? JSON.parse(readFileSync(pkgFile, "utf8")) : null;
  const scripts = pkg?.scripts ?? {};
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const flaky = readFlakyList(opts.flaky ? resolve(opts.flaky) : join(repo, ".flaky-tests"));
  const head = git(["rev-parse", "--short", "HEAD"]).out.trim();
  console.log(`verify-brief ${basename(repo)} ${base}..${head}`);

  const gates = opts.gates.length
    ? opts.gates.map((cmd, i) => [`gate${opts.gates.length > 1 ? i + 1 : ""}`, cmd])
    : scripts.check
      ? [["check", "npm run check"]]
      : [
          ...(scripts.typecheck ? [["typecheck", "npm run typecheck"]] : []),
          ...(scripts.test ? [["test", "npm test"]] : []),
        ];
  const zeroRuns = [];
  if (!gates.length) line("skip", "gate", "no check, typecheck or test script; pass --gate");
  for (const [name, cmd] of gates) {
    const r = run(name, cmd);
    if (r.code === 0) {
      line(0, name, cmd);
      if (ranZeroTests(r.out)) zeroRuns.push(`${name} passed with zero tests run`);
      continue;
    }
    const failing = failingTestFiles(r.out);
    const listed = (f) => flaky.find((x) => f === x.path || f.endsWith(`/${x.path}`) || x.path.endsWith(`/${f}`));
    if (failing.length && failing.every(listed)) {
      const results = failing.map((f) => {
        const entry = listed(f);
        const alone =
          entry.command ??
          (deps.vitest ? `npx vitest run ${entry.path}` : deps.jest ? `npx jest ${entry.path}` : `node --test ${entry.path}`);
        return { f: entry.path, code: run(`${name}-flaky-${basename(entry.path)}`, alone).code };
      });
      const bad = results.filter((x) => x.code !== 0);
      if (bad.length) {
        line(r.code, name, `${cmd} (flaky re-run failed: ${bad.map((x) => x.f).join(", ")})`);
        continue;
      }
      const again = run(`${name}-again`, cmd);
      const readLog = (path) => {
        try {
          return readFileSync(join(repo, path), "utf8");
        } catch {
          return "";
        }
      };
      const why = again.code === 0 ? null : beyondFlaky(again.out, listed, readLog);
      const alone = `flaky, passed alone: ${results.map((x) => x.f).join(", ")}`;
      if (why) line(again.code, name, `${cmd} (${alone}; the second run failed too: ${why})`);
      else line(0, name, `${cmd} (exit ${r.code}; ${alone}; the second run ${again.code === 0 ? "passed" : "failed only there"})`);
      if (again.code === 0 && ranZeroTests(again.out)) zeroRuns.push(`${name} passed with zero tests run`);
    } else {
      const named = failing.length ? `; failing: ${failing.slice(0, 3).join(", ")}${failing.length > 3 ? ", ..." : ""}` : "";
      line(r.code, name, `${cmd}${named}`);
    }
  }

  if (scripts["house-style:sync"]) {
    const r = run("sync", "npm run house-style:sync -- --check");
    line(r.code, "sync --check", "npm run house-style:sync -- --check");
  } else line("skip", "sync --check", "no house-style:sync script");
  if (scripts["format:check"]) {
    const r = run("format", "npm run format:check");
    line(r.code, "format:check", "npm run format:check");
  } else line("skip", "format:check", "no format:check script");

  const status = git(["status", "--porcelain"]).out.split("\n").filter(Boolean);
  line(status.length ? 1 : 0, "git status", status.length ? `${status.length} changed or untracked: ${status.slice(0, 3).map((s) => s.slice(3)).join(", ")}` : "clean");
  const tracked = git(["ls-files"]).out.split("\n").filter(Boolean);
  const envName = /^\.env($|[.\-_]|rc$)/;
  const envOk = /^\.env\.(example|sample|template)$/;
  const bad = tracked.filter((f) => /(^|\/)node_modules\//.test(f) || (envName.test(basename(f)) && !envOk.test(basename(f))));
  line(bad.length ? 1 : 0, "tracked", bad.length ? `node_modules or .env tracked: ${bad.slice(0, 3).join(", ")}` : "no node_modules or .env tracked");

  const pats = denyPatterns();
  const hits = [];
  let file = "";
  let lineNo = 0;
  for (const l of git(["diff", "-U0", "--no-color", "--no-ext-diff", `${base}..HEAD`]).out.split("\n")) {
    if (l.startsWith("+++ ")) file = l.replace(/^\+\+\+ (b\/)?/, "");
    else if (l.startsWith("@@")) lineNo = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    else if (l.startsWith("+")) {
      const hit = pats.find((p) => p.re.test(l.slice(1)));
      if (hit) hits.push(`${file}:${lineNo} (${hit.name})`);
      lineNo++;
    }
  }
  line(hits.length ? 1 : 0, "diff grep", hits.length ? `${hits.length} added line(s): ${hits.slice(0, 3).join(", ")}` : "no machine path, username or denied word added");

  if (opts.untouched.length) {
    const changed = git(["diff", "--name-only", `${base}..HEAD`]).out.split("\n").filter(Boolean);
    const res = opts.untouched.map(globToRegExp);
    const touched = changed.filter((f) => res.some((re) => re.test(f)));
    line(touched.length ? 1 : 0, "untouched", touched.length ? `touched: ${touched.slice(0, 3).join(", ")}` : `${opts.untouched.join(" ")} untouched`);
  } else line("skip", "untouched", "no --untouched globs");

  const entries = git(["diff", "--name-status", "-M", `${base}..HEAD`]).out.split("\n").filter(Boolean);
  const show = (side, path) => git(["show", `${side === "base" ? base : "HEAD"}:${path}`]).out;
  const net = testNet(entries, show);
  line(net.status, "test net", net.note);

  const diffText = git(["diff", "-U0", "--no-color", "--no-ext-diff", `${base}..HEAD`]).out;
  const scan = [...zeroRuns, ...gateScan(diffText, entries, show)];
  writeFileSync(join(logDir, "gate-scan.log"), scan.length ? `${scan.join("\n")}\n` : "nothing to read\n");
  line(
    scan.length ? "note" : 0,
    "gate scan",
    scan.length ? `${scan.length} to read: ${scan.slice(0, 3).join("; ")}${scan.length > 3 ? "; ... (gate-scan.log)" : ""}` : "nothing to read",
  );

  const lockfiles = git(["ls-files", "-z"])
    .out.split("\0")
    .filter((f) => basename(f) === "package-lock.json" && !/(^|\/)(node_modules|fixtures)\//.test(f));
  if (!opts.audit) line("skip", "npm audit", "--no-audit");
  else if (!lockfiles.length) line("skip", "npm audit", "no package-lock.json");
  else {
    const rootAlone = lockfiles.length === 1 && lockfiles[0] === "package-lock.json";
    let high = 0;
    const failing = [];
    const silent = [];
    for (const file of lockfiles) {
      const folder = dirname(file);
      const name = folder === "." ? "the root" : folder;
      const r = run(folder === "." ? "audit" : `audit-${folder}`, "npm audit --omit=dev --json", join(repo, folder));
      let counts = null;
      try {
        counts = JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))).metadata?.vulnerabilities ?? null;
      } catch {}
      if (!counts) {
        silent.push({ name, code: r.code });
        continue;
      }
      const n = (counts.high ?? 0) + (counts.critical ?? 0);
      high += n;
      if (n) failing.push(name);
    }
    const unread = silent.map((x) => x.name).join(", ");
    const found = `${high} high or critical (--omit=dev)`;
    if (high) {
      const where = rootAlone ? "" : ` in ${failing.join(", ")}`;
      line(1, "npm audit", `${found}${where}${silent.length ? `; no report for ${unread}` : ""}`);
    } else if (silent.length) {
      const which = rootAlone ? "" : ` for ${unread}`;
      line("skip", "npm audit", `no report${which} (exit ${silent[0].code}; offline?)`);
    } else line(0, "npm audit", found);
  }

  console.log(`${failed ? "FAIL" : "PASS"}  logs: ${logDir}`);
  return failed ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("verify-brief.mjs")) process.exit(main());
