#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { denyPatterns, gateScan, isTestFile, testNet } from "./verify-brief.mjs";

const USAGE =
  'usage: node scripts/ship-brief.mjs <repo> <base> [--gate "<cmd>"]... [--untouched <glob>]... [--flaky <file>] ' +
  '[--no-audit] [--reviewed <n>] [--push] [--audited "<the auditor\'s first line>"] [--audit-overruled "<why>"]';

const VERIFY = join(dirname(fileURLToPath(import.meta.url)), "verify-brief.mjs");
const AUDIT_SHAPE = "<pass|gaps|unsure>; push: <ok|hold>; deploy: <ok|hold|none>. <one sentence>";
const BIG = { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 };

function parseArgs(argv) {
  const opts = { passed: [], push: false, audited: null, overruled: null, reviewed: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (["--gate", "--untouched", "--flaky"].includes(a)) opts.passed.push(a, value());
    else if (a === "--no-audit") opts.passed.push(a);
    else if (a === "--push") opts.push = true;
    else if (a === "--audited") opts.audited = value().trim();
    else if (a === "--audit-overruled") opts.overruled = value().trim();
    else if (a === "--reviewed") {
      opts.reviewed = Number(value());
      if (!Number.isInteger(opts.reviewed) || opts.reviewed < 1) throw new Error("--reviewed needs a number of hits");
    } else if (a === "-h" || a === "--help") throw new Error("help");
    else if (a.startsWith("--")) throw new Error(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  if (opts.positional.length !== 2) throw new Error("needs <repo> and <base>");
  if (opts.audited === "") throw new Error("--audited needs the auditor's first line");
  if (opts.overruled === "") throw new Error("--audit-overruled needs the reason");
  return opts;
}

export function readAudit(line) {
  const m = /^(pass|gaps|unsure); push: (ok|hold); deploy: (ok|hold|none)\. (\S.*)$/.exec(line);
  return m && { verdict: m[1], push: m[2], deploy: m[3], sentence: m[4] };
}

const SECRETS = [
  { name: "private key", re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY(?: BLOCK)?-----/ },
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}|\bgithub_pat_[A-Za-z0-9_]{22,}/ },
  { name: "GitLab token", re: /\bglpat-[\w-]{20,}/ },
  { name: "npm token", re: /\bnpm_[A-Za-z0-9]{36}/ },
  { name: "AWS key", re: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/ },
  { name: "Google key", re: /\bAIza[\w-]{35}/ },
  { name: "Slack token", re: /\bxox[abeoprs]-[\w-]{10,}/ },
  { name: "Stripe key", re: /\b[rs]k_live_[A-Za-z0-9]{16,}/ },
  { name: "API key", re: /\bsk-(?:ant-|proj-)?[\w-]{32,}/ },
  { name: "signed token", re: /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/ },
];

export function scanCommits(log, mark, patterns = [...SECRETS, ...denyPatterns()]) {
  const hits = [];
  let binaries = 0;
  const [, ...parts] = log.split(mark);
  for (let k = 0; k < parts.length; k += 2) {
    const [commit, ...message] = parts[k].split("\n");
    const look = (text, place) => {
      const hit = patterns.find((p) => p.re.test(text));
      if (hit) hits.push(`${commit} ${place} (${hit.name})`);
    };
    for (const [i, text] of message.entries()) look(text, `message:${i + 1}`);
    let file = "";
    let lineNo = 0;
    let columns = 0;
    for (const l of (parts[k + 1] ?? "").split("\n")) {
      const hunk = /^(@@+) .*?\+(\d+)/.exec(l);
      if (l.startsWith("diff --")) columns = 0;
      else if (hunk) {
        columns = hunk[1].length - 1;
        lineNo = Number(hunk[2]);
      } else if (!columns) {
        if (l.startsWith("+++ ")) file = l.replace(/^\+\+\+ (?:b\/)?/, "");
        if (/^Binary files .* differ$/.test(l)) binaries++;
      } else {
        const marks = l.slice(0, columns);
        if (/^\++$/.test(marks)) look(l.slice(columns), `${file}:${lineNo}`);
        if (/^[+ ]+$/.test(marks)) lineNo++;
      }
    }
  }
  return { hits, binaries };
}

const words = (path) =>
  path
    .replace(/([a-z\d])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .split(/[^a-z\d]+/);
const named =
  (...list) =>
  (path) =>
    words(path).some((w) => list.includes(w));
const CODE = /\.(?:[cm]?[jt]sx?|py|rs|go|rb|java|kt|swift|cs|php|svelte|vue|astro|sh|bash|sql)$/;

const RISKS = [
  {
    name: "sign-in",
    path: (p) =>
      named("auth", "login", "logout", "signin", "signup", "password", "passkey", "oauth", "oidc")(p) ||
      /\bsign-(?:in|up)\b/.test(words(p).join("-")),
    line: /\b(?:verifyPassword|hashPassword|bcrypt|argon2|scrypt)\w*\(/,
  },
  { name: "sessions", path: named("session", "sessions"), line: /\b(?:create|destroy|revoke|refresh)Session\w*\(/ },
  {
    name: "tokens",
    path: (p) =>
      named("token", "tokens", "jwt")(p) && !named("theme", "design", "motion", "palette", "style", "styles", "ui")(p),
    line: /\bjwt\b|\bBearer\b|\btimingSafeEqual\(/i,
  },
  {
    name: "cookies",
    path: named("cookie", "cookies"),
    line: /\b(?:set-cookie|(?:set|clear)Cookie|httpOnly|sameSite)\b/i,
  },
  {
    name: "permissions",
    path: named("permission", "permissions", "role", "roles", "acl"),
    line: /\b(?:requireRole|hasPermission|isAdmin)\b/,
  },
  {
    name: "money",
    path: named("billing", "payment", "payments", "invoice", "invoices", "pricing", "checkout", "stripe"),
    line: /\b(?:amount|price)_?(?:cents|minor)\b/i,
  },
  {
    name: "a migration",
    path: (p) => named("migration", "migrations")(p) || p.endsWith(".sql"),
    line: /\b(?:CREATE|ALTER|DROP)\s+TABLE\b/i,
  },
  {
    name: "a delete",
    line: /\bDELETE\s+FROM\b|\bmethod:\s*["'`]DELETE["'`]|\b(?:api|app|fastify|router|server)\.delete\(|\b(?:rm|rmdir|unlink)(?:Sync)?\(|\brm\s+-[a-z]*[rf]/,
  },
  {
    name: "a Dockerfile",
    path: (p) =>
      /(?:^|\/)(?:Dockerfile|Containerfile)[^/]*$|\.dockerfile$|(?:^|\/)(?:docker-)?compose[^/]*\.ya?ml$/i.test(p),
  },
  { name: "a deploy script", path: (p) => named("deploy", "deployment")(p) && (CODE.test(p) || /\.ya?ml$/.test(p)) },
  { name: "a hook", path: (p) => /(?:^|\/)(?:hooks|\.husky|\.githooks)\//.test(p) && !/^use[A-Z-]/.test(basename(p)) },
];

export function auditorReasons(diff) {
  const found = new Map();
  let file = "";
  let lineNo = 0;
  const counts = (p) => p && !/\.mdx?$/.test(p) && !isTestFile(p);
  for (const l of diff.split("\n")) {
    if (l.startsWith("diff --git ")) {
      const paths = [/ a\/(.+?) b\//.exec(l)?.[1], / b\/(.+)$/.exec(l)?.[1]];
      file = paths[1] ?? "";
      for (const risk of RISKS)
        for (const p of paths) if (counts(p) && risk.path?.(p) && !found.has(risk.name)) found.set(risk.name, p);
    } else if (l.startsWith("@@")) lineNo = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    else if (/^(?:\+\+\+|---) /.test(l)) continue;
    else if (/^[-+]/.test(l)) {
      if (counts(file) && CODE.test(file))
        for (const risk of RISKS)
          if (!found.has(risk.name) && risk.line?.test(l.slice(1))) found.set(risk.name, `${file}:${lineNo}`);
      if (l[0] === "+") lineNo++;
    }
  }
  return [...found].map(([name, at]) => `${name} (${at})`);
}

const DOCKERFILE = /(?:^|\/)(?:Dockerfile|Containerfile)[^/]*$/;
const LOCKFILE = /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|\.nvmrc|mise\.toml)$/;

export function imageReason(changed, tracked) {
  if (!tracked.some((f) => DOCKERFILE.test(f))) return null;
  return changed.find((f) => DOCKERFILE.test(f) || LOCKFILE.test(f)) ?? null;
}

export function readVerify(out) {
  const rows = [...out.matchAll(/^ *(\d+|skip|note) {2}(\S.*?)(?: {2,}(.*))?$/gm)].map((m) => ({
    status: m[1],
    name: m[2],
    note: m[3],
  }));
  const failed = rows.filter((r) => /^[1-9]/.test(r.status)).map((r) => r.name);
  const scan = rows.find((r) => r.name === "gate scan" && r.status === "note");
  return { failed, scan: scan?.note ?? null };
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
  const git = (args, program = "git") => {
    const r = spawnSync(program, args, { cwd: repo, ...BIG });
    return { code: r.status ?? 1, out: (r.stdout ?? "").trimEnd(), err: (r.stderr || r.error?.message || "").trim() };
  };
  const remoteGit = (args) => git(args, process.env.SHIP_GIT || "git");
  const line = (status, name, note) => console.log(`${status.padStart(4)}  ${name.padEnd(14)} ${note}`);
  const stop = (name, note) => {
    line("STOP", name, note);
    console.log("Nothing was pushed.");
    return 1;
  };

  const audit = opts.audited && readAudit(opts.audited);
  if (opts.audited && !audit) return stop("audited", `the auditor's first line must read: ${AUDIT_SHAPE}`);
  const held = audit?.push === "hold" && !opts.overruled;

  const verify = spawnSync(process.execPath, [VERIFY, repo, base, ...opts.passed], BIG);
  process.stdout.write(verify.stdout ?? "");
  process.stderr.write(verify.stderr ?? "");
  if (verify.status === 2) return 2;
  const head = git(["rev-parse", "HEAD"]).out;
  const short = head.slice(0, 7);
  const { failed, scan: scanNote } = readVerify(verify.stdout ?? "");
  const later = ["test net", "diff grep"];
  if (verify.status !== 0 && (!failed.length || failed.some((name) => !later.includes(name))))
    return stop("verify-brief", failed.filter((name) => !later.includes(name)).join(", ") || `exit ${verify.status}`);

  const branch = git(["symbolic-ref", "--quiet", "--short", "HEAD"]).out;
  const remote = branch && git(["config", `branch.${branch}.remote`]).out;
  const target = branch && git(["config", `branch.${branch}.merge`]).out;
  let from = base;
  let upstream = "";
  if (remote && target) {
    const fetched = remoteGit(["fetch", remote]);
    if (fetched.code !== 0) return stop("fetch", fetched.err.split("\n").at(-1) || `exit ${fetched.code}`);
    upstream = git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]).out;
    if (!upstream) return stop("fetch", `${target} is not on ${remote}; push the branch once by hand`);
    const behind = Number(git(["rev-list", "--count", `${head}..${upstream}`]).out);
    if (behind) return stop("fetch", `${branch} is ${behind} behind ${upstream}; bring it up to date and verify again`);
    from = upstream;
    line("0", "fetch", `${upstream}, not behind`);
  } else line("skip", "fetch", `${branch || "a detached HEAD"} has no upstream`);

  const outgoing = git(["rev-list", "--count", `${from}..${head}`]).out;
  const mark = randomUUID();
  const shape = [`--format=${mark}%h%n%B${mark}`, "-p", "--cc", "-U0", "--no-color", "--no-ext-diff", "--no-textconv"];
  const log = git(["log", ...shape, `${from}..${head}`]);
  if (log.code !== 0) return stop("scan", log.err);
  const { hits, binaries } = scanCommits(log.out, mark);
  for (const hit of hits.slice(0, 20)) console.log(`      ${hit}`);
  if (hits.length && hits.length !== opts.reviewed) {
    const how = opts.reviewed
      ? `, not the ${opts.reviewed} you reviewed`
      : `; read each, then pass --reviewed ${hits.length}`;
    return stop("scan", `${hits.length} hit(s) in ${outgoing} outgoing commit(s)${how}`);
  }
  if (!hits.length && failed.includes("diff grep"))
    return stop("verify-brief", "diff grep, on a commit that is already out");
  const unread = binaries ? `; ${binaries} binary file(s) not read` : "";
  line(
    "0",
    "scan",
    `${outgoing} outgoing commit(s), ${hits.length ? `${hits.length} reviewed hit(s)` : "no hit"}${unread}`,
  );

  const reasons = auditorReasons(git(["diff", "-U0", "-M", "--no-color", "--no-ext-diff", `${base}..${head}`]).out);
  if (failed.includes("test net")) reasons.push("a test-net loss");
  if (scanNote) reasons.push(`the gate scan (${scanNote.replace(/:.*/s, "")})`);
  // What goes out with the push but is older than the brief's base is read commit by commit, a merge against
  // its first parent, so a resolution made by hand is read too.
  const older = git(["rev-list", "--reverse", "--abbrev-commit", `${from}..${base}`]).out.split("\n").filter(Boolean);
  for (const commit of older) {
    const one = ["log", "-1", "--format=", "--diff-merges=first-parent", "-M", "--no-color", "--no-ext-diff", "--no-textconv"];
    const diff = git([...one, "-p", "-U0", commit]);
    const names = git([...one, "--name-status", commit]);
    if (diff.code !== 0 || names.code !== 0) return stop("auditor", `can't read ${commit}: ${diff.err || names.err}`);
    const entries = names.out.split("\n").filter((l) => l.includes("\t"));
    const show = (side, path) => git(["show", `${commit}${side === "base" ? "^" : ""}:${path}`]).out;
    for (const reason of auditorReasons(diff.out)) reasons.push(reason.replace(" (", ` in ${commit} (`));
    if (testNet(entries, show).status === 1) reasons.push(`a test-net loss in ${commit}`);
    const hits = gateScan(diff.out, entries, show);
    for (const hit of hits.slice(0, 5)) console.log(`      ${commit} ${hit}`);
    if (hits.length) reasons.push(`the gate scan in ${commit} (${hits.length} to read)`);
  }
  line(reasons.length ? "due" : "0", "auditor", reasons.length ? reasons.join(", ") : "not due");
  if (audit) line(held ? "hold" : "0", "audited", opts.audited);
  if (audit?.push === "hold" && opts.overruled) line("0", "overruled", opts.overruled);
  if (audit?.deploy === "hold") line("hold", "deploy", audit.sentence);

  const list = (...args) => git(args).out.split("\n").filter(Boolean);
  const changed = imageReason(list("diff", "--name-only", `${base}..${head}`), list("ls-files"));
  if (changed) line("due", "image", `${changed} changed: node ${join(dirname(VERIFY), "check-image.mjs")} ${repo}`);

  if (!upstream) {
    console.log("No upstream, so there is nothing to push to.");
    return 0;
  }
  if (outgoing === "0") {
    console.log(`Nothing to push: ${upstream} has ${short}.`);
    return 0;
  }
  if (!opts.push && held) {
    console.log(`Held: ${outgoing} commit(s) for ${upstream}. ${audit.sentence}`);
    return 0;
  }
  if (!opts.push) {
    const unaudited = reasons.length && !opts.audited ? ' and --audited "<the auditor\'s first line>"' : "";
    console.log(`Ready: ${outgoing} commit(s) for ${upstream}. Push with --push${unaudited}.`);
    return 0;
  }
  if (reasons.length && !opts.audited)
    return stop("auditor", 'send brief-auditor first, then pass --audited "<its first line>"');
  if (held)
    return stop("auditor", `push: hold. ${audit.sentence} If the user says to push it, pass --audit-overruled "<why>"`);
  const pushed = remoteGit(["push", "--no-follow-tags", remote, `${head}:${target}`]);
  if (pushed.code !== 0) return stop("push", pushed.err.split("\n").slice(-3).join(" "));
  console.log(`Pushed ${outgoing} commit(s) to ${upstream}, now at ${short}.`);
  return 0;
}

if (process.argv[1] && existsSync(process.argv[1]) && basename(process.argv[1]) === "ship-brief.mjs")
  process.exitCode = main();
