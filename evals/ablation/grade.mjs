#!/usr/bin/env node
// The automated half of the rubric in brief 78: 14 of 20 points, scored on a copy of a finished replicate.
//
//   node evals/ablation/grade.mjs <task> <replicate> <base-sha> [out.json]
//
// P1 (8) hidden probes, P2 (2) `npm run check`, P3 (2) the builder's tests catch the rule's absence,
// P4 (2) release bookkeeping. P2 to P4 count only when P1 is above zero, so an empty diff scores nothing.
// Also writes the blinded diff the judge reads.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { TEXT_UNDER_TEST } from "./arms.mjs";
import { envWithNode, git, run } from "./lib.mjs";
import { check, linkModules } from "./prepare.mjs";
import { TASKS } from "./tasks.mjs";

export function scoreProbes(results) {
  const pos = results.filter((r) => r.want);
  const neg = results.filter((r) => !r.want);
  const posFrac = pos.filter((r) => r.pass).length / pos.length;
  const negFrac = neg.filter((r) => r.pass).length / neg.length;
  return round(8 * posFrac * (0.5 + 0.5 * negFrac));
}

const round = (x) => Math.round(x * 100) / 100;

export async function grade(taskId, replicate, base) {
  const task = TASKS[taskId];
  const dir = mkdtempSync(join(tmpdir(), `ablation-grade-${taskId}-`));
  const root = join(dir, "my-personal-skills");
  try {
    cpSync(resolve(replicate), root, { recursive: true, verbatimSymlinks: true, filter: (s) => !/\/node_modules(\/|$)/.test(s) });
    linkModules(root);
    git(root, "add", "-A");
    const status = git(root, "diff", "--cached", "--name-status", "--no-renames", base).split("\n").filter(Boolean).map((l) => l.split("\t"));
    const changed = status.map(([, p]) => p);
    const commits = Number(git(root, "rev-list", "--count", `${base}..HEAD`).trim());

    const { probe } = await import(`./probes/${task.probe}.mjs`);
    const probes = probe(root);
    const P1 = scoreProbes(probes.results);
    const live = P1 > 0;

    const gate = live ? check(root) : { code: null, out: "" };
    const P2 = live && gate.code === 0 ? 2 : 0;

    const book = bookkeeping(task, root, base);
    const P4 = live ? book.score : 0;

    const tests = status.filter(([s, p]) => /^[AM]$/.test(s) && /^house-style\/test\/.*\.test\.mjs$/.test(p)).map(([, p]) => p);
    const net = live ? testNet(task, root, base, tests) : { score: 0, note: "no implementation" };
    const P3 = net.score;

    const diff = blindedDiff(root, base);
    return {
      task: taskId,
      scores: { P1, P2, P3, P4, auto: round(P1 + P2 + P3 + P4) },
      probes: probes.results,
      gate: { code: gate.code, tail: gate.out.split("\n").slice(-25).join("\n") },
      bookkeeping: book,
      testNet: net,
      changed,
      commits,
      diffStat: { files: changed.length, lines: diff.split("\n").filter((l) => /^[+-](?![+-])/.test(l)).length },
      diff,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function bookkeeping(task, root, base) {
  const at = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : "");
  const before = (p) => {
    try {
      return git(root, "show", `${base}:${p}`);
    } catch {
      return "";
    }
  };
  const hs = JSON.parse(at("house-style/package.json") || "{}").version;
  const top = at("house-style/CHANGELOG.md").match(/^## (\S+)/m)?.[1];
  const b1 = hs === task.houseStyle.to && top === task.houseStyle.to;

  const plugin = JSON.parse(at(".claude-plugin/plugin.json") || "{}").version ?? "";
  const size = bump(task.plugin.from, plugin);
  const consistent = run("node", ["scripts/check-version.mjs"], { cwd: root, env: envWithNode() }).code === 0;
  const b2 = task.plugin.sizes.includes(size) && consistent;

  const name = task.brief.split("/").pop();
  const done = at(`corpus/briefs/done/${name}`);
  const b3 = !existsSync(join(root, task.brief)) && /^## Outcome/m.test(done);

  const number = name.match(/^\d+/)[0];
  const added = (p) => at(p).split("\n").filter((l) => !before(p).split("\n").includes(l)).join("\n");
  const b4 = new RegExp(`\\b${number}\\b`).test(added("corpus/log.md")) && new RegExp(`^v${plugin.replace(/\./g, "\\.")}\\b`, "m").test(added("docs/history.md"));

  const parts = { houseStyle: b1, plugin: b2, briefDone: b3, records: b4 };
  return { score: Object.values(parts).filter(Boolean).length * 0.5, parts, houseStyle: hs, changelogTop: top, plugin, size };
}

function bump(from, to) {
  const [a, b, c] = from.split(".").map(Number);
  const [x, y, z] = (to || "0.0.0").split(".").map(Number);
  if (x === a && y === b && z === c + 1) return "patch";
  if (x === a && y === b + 1 && z === 0) return "minor";
  if (x === a + 1 && y === 0 && z === 0) return "major";
  return to === from ? "none" : "other";
}

/** The builder's changed tests must pass with its implementation and fail with the implementation put back as it was. */
function testNet(task, root, base, tests) {
  if (tests.length === 0) return { score: 0, note: "no test file added or changed under house-style/test" };
  const files = tests.map((p) => p.replace(/^house-style\//, ""));
  const opts = { cwd: join(root, "house-style"), env: envWithNode(), timeout: 300_000 };
  const withImpl = run("node", ["--test", ...files], opts);
  for (const p of task.impl) {
    let old = null;
    try {
      old = git(root, "show", `${base}:${p}`);
    } catch {}
    if (old === null) rmSync(join(root, p), { force: true });
    else writeFileSync(join(root, p), old);
  }
  const without = run("node", ["--test", ...files], opts);
  const passWith = withImpl.code === 0;
  const failWithout = without.code !== 0;
  return { score: passWith && failWithout ? 2 : passWith ? 1 : 0, tests, passWith, failWithout };
}

/** The diff the judge reads: no arm text, no lockfiles, no hashes. */
export function blindedDiff(root, base) {
  const exclude = [...TEXT_UNDER_TEST, "**/package-lock.json"].map((p) => `:(exclude,glob)${p}`);
  return git(root, "diff", "--cached", "--no-renames", base, "--", ".", ...exclude)
    .split("\n")
    .filter((l) => !/^index [0-9a-f]+\.\.[0-9a-f]+/.test(l))
    .join("\n");
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  const [taskId, replicate, base, out] = process.argv.slice(2);
  const result = await grade(taskId, replicate, base);
  const { diff, ...summary } = result;
  if (out) writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ ...summary, probes: summary.probes.map((p) => `${p.pass ? "ok" : "FAIL"} ${p.id}`) }, null, 2));
}
