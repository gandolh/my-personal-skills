#!/usr/bin/env node
// Usage: node simplify-scope.mjs <repo> [--since <days>] [--ext <list>]
// Prints the source files of the repo's last commit that are most worth simplifying, best first, one a line. A file's
// score is its line count times one more than its commits in the last <days> days. It prints nothing and exits 0 when
// no file qualifies, and exits 2 when it can't read the repo.
import { spawnSync } from "node:child_process";

const USAGE = "usage: node simplify-scope.mjs <repo> [--since <days>] [--ext <list>]";
const EXTENSIONS = "ts,tsx,js,jsx,mjs,cjs,rs,py";
const MAX_FILES = 6;
const MAX_LINES = 2000;
const MIN_LINES = 80;
const SKIPPED_FOLDERS = new Set(["e2e", "__tests__", "fixtures", "dist", "build", "coverage", "vendor", "node_modules", "generated", "__generated__"]);
const TEST_FILE = /\.(test|spec)\./;
const GENERATED_NAME = /\.(generated|gen)\.|\.min\.[cm]?js$|\.d\.[cm]?ts$/;
const LOCKFILE = /^(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|bun\.lockb|go\.sum)$|\.lock$/;
const GENERATED_MARK = /@generated\b|\bDO NOT EDIT\b|\b[Aa]uto(matically |-)?[Gg]enerated\b/;
// A comment that opens with "Written by scripts/bake.mjs" or the like: the file is a script's output.
const SCRIPT_OUTPUT =
  /^\s*(?:\/\/+|#|\/\*+|\*)\s*(?:this file (?:is|was) )?(?:written|made|generated) (?:from \S+ )?by [`'"]?[\w@./-]*\w\.(?:mjs|js|ts|py|sh)\b/im;

const fail = (message) => {
  console.error(message);
  process.exit(2);
};

function options(args) {
  const o = { repo: undefined, days: 90, extensions: EXTENSIONS };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--since") o.days = Number(args[++i]);
    else if (args[i] === "--ext") o.extensions = args[++i];
    else if (args[i].startsWith("--") || o.repo !== undefined) fail(USAGE);
    else o.repo = args[i];
  }
  if (o.repo === undefined || !o.extensions || !Number.isInteger(o.days) || o.days < 1) fail(USAGE);
  o.extensions = o.extensions.split(",").map((e) => `.${e.trim().replace(/^\./, "")}`);
  return o;
}

function git(repo, args, input) {
  const r = spawnSync("git", ["-C", repo, ...args], { input, maxBuffer: 1024 * 1024 * 1024 });
  if (r.status !== 0) fail(`simplify-scope: git ${args[0]} failed in ${repo}: ${r.stderr ?? r.error}`);
  return r.stdout;
}

function wanted(path, extensions) {
  const parts = path.split("/");
  const name = parts.pop();
  if (parts.some((p) => SKIPPED_FOLDERS.has(p))) return false;
  if (TEST_FILE.test(name) || GENERATED_NAME.test(name) || LOCKFILE.test(name)) return false;
  return extensions.some((e) => name.endsWith(e));
}

/** The files of the last commit that pass the path rules, as { path, oid }. Links and submodules stay out. */
function tracked(repo, extensions) {
  const entries = git(repo, ["ls-tree", "-r", "-z", "HEAD"]).toString("utf8").split("\0").filter(Boolean);
  return entries.flatMap((entry) => {
    const [meta, path] = entry.split("\t");
    const [mode, , oid] = meta.split(" ");
    return mode.startsWith("100") && wanted(path, extensions) ? [{ path, oid }] : [];
  });
}

/** The text of each blob, in the order of the ids, read with one git call. */
function blobs(repo, oids) {
  if (!oids.length) return [];
  const out = git(repo, ["cat-file", "--batch"], `${oids.join("\n")}\n`);
  let at = 0;
  return oids.map(() => {
    const end = out.indexOf("\n", at);
    const size = Number(out.toString("utf8", at, end).split(" ")[2]);
    const text = out.toString("utf8", end + 1, end + 1 + size);
    at = end + 1 + size + 1;
    return text;
  });
}

function commitCounts(repo, days) {
  const args = ["log", `--since=${days}.days.ago`, "--no-renames", "--relative", "--name-only", "--format=", "-z"];
  const counts = new Map();
  for (const name of git(repo, args).toString("utf8").split("\0")) {
    const path = name.replace(/^\n+/, "");
    if (path) counts.set(path, (counts.get(path) ?? 0) + 1);
  }
  return counts;
}

const lineCount = (text) => text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
const marked = (text) => {
  const head = text.split("\n", 5).join("\n");
  return GENERATED_MARK.test(head) || SCRIPT_OUTPUT.test(head);
};

function scope(repo, days, extensions) {
  const files = tracked(repo, extensions);
  const texts = blobs(repo, files.map((f) => f.oid));
  const commits = commitCounts(repo, days);
  const ranked = files
    .map((f, i) => ({ path: f.path, text: texts[i], lines: lineCount(texts[i]) }))
    .filter((f) => f.lines >= MIN_LINES && !marked(f.text))
    .map((f) => ({ ...f, score: f.lines * (1 + (commits.get(f.path) ?? 0)) }))
    .sort((a, b) => b.score - a.score || (a.path < b.path ? -1 : 1));
  const list = [];
  let held = 0;
  for (const f of ranked) {
    if (list.length === MAX_FILES || held >= MAX_LINES) break;
    list.push(f.path);
    held += f.lines;
  }
  return list;
}

const { repo, days, extensions } = options(process.argv.slice(2));
for (const path of scope(repo, days, extensions)) console.log(path);
