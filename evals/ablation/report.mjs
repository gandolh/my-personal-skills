#!/usr/bin/env node
// The scorecard and the prune rule of brief 78, applied to graded runs. Written before any run.
//
//   node evals/ablation/report.mjs <out>
//
// A run's score is its automated points (grade.json, 0-14) plus its judge points (0-6). Per task and arm, the median
// of the replicates; per arm, the mean of the two task medians (S). Then:
//   - the domain text (corpus/CLAUDE.md, docs/writing-skills.md) stays only if S(B) >= S(C) + 2;
//   - the plugin and session-start text stay loaded for this repo's work only if S(A) >= max(S(B), S(C)) + 2;
//   - a larger text set that scores 2 or more below a smaller one is reported as harmful;
//   - if A0 ran and S(A0) >= S(A) + 2, the 2026-12-21 prune hurt, and the pruned text comes back.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { audit } from "./audit.mjs";
import { median } from "./lib.mjs";

export const MARGIN = 2;

export function decide(S) {
  const out = [];
  const has = (a) => Number.isFinite(S[a]);
  if (has("B") && has("C")) {
    out.push({ unit: "domain text (corpus/CLAUDE.md, docs/writing-skills.md)", keep: S.B >= S.C + MARGIN, test: `S(B) ${S.B} >= S(C) ${S.C} + ${MARGIN}` });
  }
  if (has("A") && has("B") && has("C")) {
    const floor = Math.max(S.B, S.C);
    out.push({ unit: "plugin skills and session-start text, for this repo's work", keep: S.A >= floor + MARGIN, test: `S(A) ${S.A} >= max(S(B), S(C)) ${floor} + ${MARGIN}` });
  }
  const order = ["C", "B", "A"].filter(has);
  const harmful = [];
  for (let i = 0; i < order.length; i++) {
    for (let k = i + 1; k < order.length; k++) {
      if (S[order[k]] <= S[order[i]] - MARGIN) harmful.push(`${order[k]} scores ${S[order[i]] - S[order[k]]} below ${order[i]}`);
    }
  }
  if (has("A0") && has("A")) out.push({ unit: "the 2026-12-21 prune", keep: !(S.A0 >= S.A + MARGIN), test: `not S(A0) ${S.A0} >= S(A) ${S.A} + ${MARGIN}` });
  return { decisions: out, harmful };
}

export function collect(out) {
  const judged = {};
  const keyFile = join(out, "judge", "key.json");
  if (existsSync(keyFile)) {
    const key = JSON.parse(readFileSync(keyFile, "utf8"));
    for (const [id, source] of Object.entries(key)) {
      const f = join(out, "judge", source.split("-")[0], `${id}.json`);
      if (existsSync(f)) judged[source] = JSON.parse(readFileSync(f, "utf8"));
    }
  }
  const rows = [];
  for (const r of existsSync(join(out, "runs")) ? readdirSync(join(out, "runs")).sort() : []) {
    const g = join(out, "runs", r, "grade.json");
    if (!existsSync(g)) continue;
    const grade = JSON.parse(readFileSync(g, "utf8"));
    const [task, arm, rep] = r.split("-");
    const j = judged[r];
    const a = audit(join(out, "runs", r));
    rows.push({
      run: r, task, arm, rep: Number(rep),
      ...grade.scores,
      judge: j?.judge ?? null,
      total: j?.judge == null ? null : grade.scores.auto + j.judge,
      costUsd: a.result.costUsd, turns: a.result.turns, subtype: a.result.subtype,
      flags: a.flags.length,
    });
  }
  return { rows, judged };
}

export function scorecard(rows) {
  const M = {};
  for (const r of rows) {
    if (r.total == null) continue;
    ((M[r.task] ??= {})[r.arm] ??= []).push(r.total);
  }
  const med = {};
  for (const [t, arms] of Object.entries(M)) for (const [a, xs] of Object.entries(arms)) (med[t] ??= {})[a] = median(xs);
  const S = {};
  const arms = [...new Set(rows.map((r) => r.arm))];
  const tasks = Object.keys(med);
  for (const a of arms) {
    const per = tasks.map((t) => med[t][a]).filter(Number.isFinite);
    if (per.length === tasks.length) S[a] = Math.round((per.reduce((x, y) => x + y, 0) / per.length) * 100) / 100;
  }
  return { medians: med, S };
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  const out = resolve(process.argv[2]);
  const { rows } = collect(out);
  console.table(rows.map(({ run, P1, P2, P3, P4, auto, judge, total, costUsd, turns, subtype, flags }) => ({ run, P1, P2, P3, P4, auto, judge, total, costUsd, turns, subtype, flags })));
  const card = scorecard(rows);
  console.log(JSON.stringify({ ...card, ...decide(card.S) }, null, 2));
}
