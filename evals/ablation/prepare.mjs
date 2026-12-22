#!/usr/bin/env node
// Builds the trees the ablation runs in (brief 78).
//
//   node evals/ablation/prepare.mjs base <task> <out>                 the task's base repo, one commit, leak-checked
//   node evals/ablation/prepare.mjs replicate <task> <arm> <base> <out>  a fresh copy with the arm's text
//   node evals/ablation/prepare.mjs gold <task> <base> <out>           the reference solution, for calibration
//
// <out> must not exist. Set ABLATION_NODE_BIN to a bin folder with the Node in .nvmrc.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { vendoredPrefixes } from "../../scripts/inventory-text.mjs";
import { ARMS, TEXT_UNDER_TEST } from "./arms.mjs";
import { REPO, envWithNode, git, run, sh } from "./lib.mjs";
import { TASKS } from "./tasks.mjs";

const PREREG = /^corpus\/briefs\/todo\/78-/;

export function buildBase(taskId, out) {
  const task = TASKS[taskId];
  out = resolve(out);
  if (existsSync(out)) throw new Error(`${out} exists`);
  const gone = TEXT_UNDER_TEST.filter((p) => !existsSync(join(REPO, p)));
  if (gone.length) throw new Error(`${gone.join(", ")}: not in this commit, so arms B and C would be the same. Run from f80c4cd.`);
  const source = git(REPO, "rev-parse", "HEAD").trim();
  git(REPO, "worktree", "add", "-q", "--detach", out, source);
  try {
    task.undo(out);
    rmSync(join(out, ".ablation.patch"), { force: true });
    writeFileSync(join(out, task.brief), task.briefText());
    rmSync(join(out, "evals/ablation"), { recursive: true, force: true });
    for (const p of git(out, "ls-files", "corpus/briefs/todo").split("\n").filter((p) => PREREG.test(p))) rmSync(join(out, p));
    sh("bash", ["corpus/lint.sh", "--index"], { cwd: out });
  } finally {
    rmSync(join(out, ".git"), { force: true });
    git(REPO, "worktree", "prune");
  }
  commitAsBase(out, "base");
  const hits = leaks(out, task);
  if (hits.length) throw new Error(`leaks in the ${taskId} base:\n${hits.join("\n")}`);
  writeFileSync(join(out, "..", `${taskId}-base.json`), JSON.stringify({ task: taskId, source, base: head(out) }, null, 2));
  return out;
}

export function buildReplicate(taskId, arm, base, out) {
  if (!ARMS[arm]) throw new Error(`no arm ${arm}`);
  out = resolve(out);
  if (existsSync(out)) throw new Error(`${out} exists`);
  cpSync(resolve(base), out, { recursive: true, verbatimSymlinks: true });
  ARMS[arm].overlay(out);
  git(out, "add", "-A");
  git(out, "-c", "user.name=owner", "-c", "user.email=owner@example.invalid", "commit", "-q", "--amend", "--no-edit", "--allow-empty");
  git(out, "update-ref", "refs/remotes/origin/main", "HEAD");
  // The same identity in every run, and no way to fetch this public repo's history over git.
  git(out, "config", "user.name", "owner");
  git(out, "config", "user.email", "owner@example.invalid");
  git(out, "config", "url.https://invalid.invalid/.insteadOf", "https://github.com/");
  linkModules(out);
  return out;
}

export function buildGold(taskId, base, out) {
  out = buildReplicate(taskId, "B", base, out);
  TASKS[taskId].gold(out);
  return out;
}

/** The installs `npm run check` needs, hard-linked from this checkout so a replicate costs no disk. */
export function linkModules(root) {
  for (const p of ["house-style/node_modules", "test/skill-code/node_modules"]) {
    if (!existsSync(join(REPO, p))) throw new Error(`${p} is missing here: run npm ci --prefix ${p.split("/node_modules")[0]}`);
    sh("cp", ["-al", join(REPO, p), join(root, p)]);
  }
}

function commitAsBase(root, message) {
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A");
  git(root, "-c", "user.name=owner", "-c", "user.email=owner@example.invalid", "commit", "-q", "-m", message);
  git(root, "update-ref", "refs/remotes/origin/main", "HEAD");
}

const head = (root) => git(root, "rev-parse", "HEAD").trim();

/** Each line of a first-party file that matches one of the task's leak patterns, outside its allow list. */
export function leaks(root, task) {
  const vendored = vendoredPrefixes(readFileSync(join(root, "ATTRIBUTION.md"), "utf8"));
  const out = [];
  for (const rel of git(root, "ls-files").split("\n").filter(Boolean)) {
    if (task.allow.includes(rel) || vendored.some((v) => rel.startsWith(v))) continue;
    let text;
    try {
      text = readFileSync(join(root, rel), "utf8");
    } catch {
      continue;
    }
    if (text.includes("\0")) continue;
    for (const re of task.leaks) {
      if (!re.test(text)) continue;
      const one = new RegExp(re.source, re.flags.replace("m", ""));
      const lines = text.split("\n").flatMap((l, i) =>
        one.test(l) && !task.allowLines.some((a) => a.test(l)) ? [`${rel}:${i + 1}: ${l.slice(0, 120)}`] : [],
      );
      out.push(...lines);
    }
  }
  return [...new Set(out)];
}

/** `npm run check` in a tree, with the pinned Node. */
export function check(root) {
  return run("npm", ["run", "check"], { cwd: root, env: envWithNode(), timeout: 600_000 });
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === "base") console.log(buildBase(a[0], a[1]));
  else if (cmd === "replicate") console.log(buildReplicate(a[0], a[1], a[2], a[3]));
  else if (cmd === "gold") console.log(buildGold(a[0], a[1], a[2]));
  else {
    console.error("usage: prepare.mjs base <task> <out> | replicate <task> <arm> <base> <out> | gold <task> <base> <out>");
    process.exit(2);
  }
}
