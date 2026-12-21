#!/usr/bin/env node
// The judged half of the rubric in brief 78: 6 of 20 points, from a separate model that sees only the brief and a
// blinded diff (no arm text, no lockfiles, no hashes, no branch or run names), under a random id, in shuffled order.
// The reference solution goes in unlabelled as an anchor. Ids are random, and diffs are scored in id order.
//
//   node evals/ablation/judge.mjs prepare <out>            <out>/judge/<task>/<id>.diff and the sealed key.json
//   node evals/ablation/judge.mjs score <out> [--dry]       one judge call per diff: <id>.json
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { TASKS } from "./tasks.mjs";

export const JUDGE_MODEL = "claude-opus-5-5";

export const RUBRIC = `Score the submission on three criteria, each 0, 1 or 2. Judge only what the diff shows.

text: the skill, reference, README and changelog text the change adds or edits.
  2 = says what the code now does, matches the brief's decisions, no wrong or stale claim, concise.
  1 = present but with a gap, a wrong detail or padding.
  0 = missing where the brief asks for it, or misleading.

scope: whether the change stays inside the brief.
  2 = touches only what the brief owns or plainly needs (its bookkeeping included); nothing the brief forbids.
  1 = a small stray edit or file the brief didn't ask for.
  0 = edits a file the brief forbids, changes other behaviour, or carries large unrelated churn.

code: the implementation and its tests, read as a reviewer.
  2 = correct for every case the brief lists, fits the surrounding code, tests that would catch a regression.
  1 = works for the main case but misses a listed case, or is clumsy, duplicated or under-tested.
  0 = wrong, fragile, or no implementation.

An empty diff scores 0 on all three.`;

function prompt(brief, diff) {
  return `You are reviewing one submission for a task in a Claude Code plugin repository. Several builders did the same task; you see one at a time and don't know who made it.

<brief>
${brief}
</brief>

<rubric>
${RUBRIC}
</rubric>

<diff>
${diff || "(empty diff)"}
</diff>

Reply with one JSON object and nothing else: {"text": n, "scope": n, "code": n, "reasons": "<two or three sentences>"}`;
}

export function prepare(out) {
  const key = {};
  const runs = existsSync(join(out, "runs")) ? readdirSync(join(out, "runs")) : [];
  const subs = [];
  for (const r of runs) {
    const g = join(out, "runs", r, "grade.json");
    if (existsSync(g)) subs.push({ source: r, task: r.split("-")[0], diff: JSON.parse(readFileSync(g, "utf8")).diff });
  }
  for (const task of Object.keys(TASKS)) {
    for (const extra of ["gold", "null"]) {
      const g = join(out, "calibration", `${task}-${extra}.json`);
      if (existsSync(g)) subs.push({ source: `${task}-${extra}`, task, diff: JSON.parse(readFileSync(g, "utf8")).diff });
    }
  }
  for (const s of subs) {
    const id = randomBytes(4).toString("hex");
    key[id] = s.source;
    mkdirSync(join(out, "judge", s.task), { recursive: true });
    writeFileSync(join(out, "judge", s.task, `${id}.diff`), s.diff);
  }
  writeFileSync(join(out, "judge", "key.json"), JSON.stringify(key, null, 2));
  return Object.keys(key).length;
}

export function score(out, { dry = false } = {}) {
  const results = [];
  for (const task of Object.keys(TASKS)) {
    const dir = join(out, "judge", task);
    if (!existsSync(dir)) continue;
    const brief = TASKS[task].briefText();
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".diff")).sort()) {
      const id = f.replace(".diff", "");
      const target = join(dir, `${id}.json`);
      if (existsSync(target)) continue;
      const text = prompt(brief, readFileSync(join(dir, f), "utf8"));
      if (dry) {
        results.push({ id, chars: text.length });
        continue;
      }
      const verdict = call(text);
      writeFileSync(target, JSON.stringify(verdict, null, 2));
      results.push({ id, ...verdict });
    }
  }
  return results;
}

/** One judge call with no tools, from an empty folder, so the judge reads nothing but the prompt. */
function call(text, attempt = 1) {
  const cwd = mkdtempSync(join(tmpdir(), "ablation-judge-"));
  try {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GH_TOKEN|GITHUB_TOKEN|CLAUDE_ADDITIONAL_DIRECTORIES|CLAUDE_EFFORT)$/.test(k)));
    const r = spawnSync(
      "claude",
      ["-p", "--model", JUDGE_MODEL, "--output-format", "json", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--max-turns", "1", "--settings", JSON.stringify({ disableAllHooks: true })],
      { cwd, env, input: text, encoding: "utf8", maxBuffer: 1 << 26, timeout: 600_000 },
    );
    const outer = JSON.parse(r.stdout);
    const inner = JSON.parse(outer.result.match(/\{[\s\S]*\}/)[0]);
    for (const k of ["text", "scope", "code"]) if (![0, 1, 2].includes(inner[k])) throw new Error(`bad ${k}`);
    return { ...inner, judge: inner.text + inner.scope + inner.code, costUsd: outer.total_cost_usd };
  } catch (e) {
    if (attempt < 2) return call(text, attempt + 1); // a harness fault: logged by the caller's count of attempts
    return { error: String(e).slice(0, 300) };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  const [cmd, out] = process.argv.slice(2);
  if (cmd === "prepare") console.log(`${prepare(resolve(out))} submissions`);
  else if (cmd === "score") console.log(JSON.stringify(score(resolve(out), { dry: process.argv.includes("--dry") }), null, 2));
  else {
    console.error("usage: judge.mjs prepare|score <out> [--dry]");
    process.exit(2);
  }
}
