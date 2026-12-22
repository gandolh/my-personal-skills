#!/usr/bin/env node
// Runs ablation replicates (brief 78), each in its own mount namespace: the replicate is mounted at
// /work/my-personal-skills, so every run sees the same path, and this checkout, the other replicates, the
// harness, Claude's own project and plugin folders and any ABLATION_HIDE path are covered with empty folders.
//
//   node evals/ablation/run.mjs --out <dir> --jobs t1:C,B,A;t2:C,B,A --reps 3 --parallel 3 [--dry]
//
// Needs root (for the mounts), ABLATION_NODE_BIN (a bin folder with the Node in .nvmrc) and built bases in
// <out>/bases/<task> (prepare.mjs base). Each job writes <out>/runs/<task>-<arm>-<rep>/: the replicate,
// transcript.jsonl (stream-json), stderr.txt and meta.json.
import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { ARMS } from "./arms.mjs";
import { NODE, REPO, git, run } from "./lib.mjs";
import { buildReplicate } from "./prepare.mjs";
import { TASKS } from "./tasks.mjs";

export const MODEL = "claude-sonnet-5-5";
export const MAX_TURNS = 120;
export const MAX_BUDGET_USD = 4;
const WORK = "/work/my-personal-skills";
const NODE_MOUNT = "/opt/ablation-node";

// Variables of the calling session that would leak access or settings into a run.
const DROP_ENV = /^(GH_TOKEN|GITHUB_TOKEN|CLAUDE_ADDITIONAL_DIRECTORIES|CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD|CLAUDE_CODE_SYNC_PLUGINS|CLAUDE_CODE_SYNC_SKILLS|CLAUDE_EFFORT|CLAUDE_CODE_CHILD_NOTES_DIR|CLAUDE_CODE_MESSAGING_SOCKET|CLAUDE_CODE_MESSAGING_TOKEN|CLAUDE_CODE_TEE_SDK_STDOUT|CLAUDE_AFTER_LAST_COMPACT|CLAUDE_CODE_REQUIRED_PLUGINS_HOLD|CLAUDE_CODE_SESSION_ID|CLAUDE_CODE_REMOTE_SESSION_ID)$/;

export function claudeArgs(task, arm, sessionStart) {
  const args = [
    "-p", task.prompt,
    "--model", MODEL,
    "--output-format", "stream-json",
    "--verbose",
    "--no-session-persistence",
    "--max-turns", String(MAX_TURNS),
    "--max-budget-usd", String(MAX_BUDGET_USD),
    "--permission-mode", "bypassPermissions",
    "--disallowedTools", "WebFetch,WebSearch",
    "--strict-mcp-config",
    "--settings", JSON.stringify({ disableAllHooks: true }),
  ];
  if (ARMS[arm].plugin) args.push("--plugin-dir", WORK, "--append-system-prompt", sessionStart);
  return args;
}

/** The SessionStart hook's context for a replicate, as the plugin would add it. */
export function sessionStartText(replicate) {
  const r = run("node", [join(replicate, "hooks/session-start.mjs")], {
    cwd: replicate,
    input: JSON.stringify({ hook_event_name: "SessionStart", source: "startup", cwd: replicate }),
  });
  const text = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  if (text.includes(replicate)) throw new Error("the session-start text names the replicate's real path");
  return text;
}

function hiddenPaths(out) {
  const home = homedir();
  const extra = (process.env.ABLATION_HIDE ?? "").split(":").filter(Boolean);
  return [REPO, resolve(out), ...["projects", "plugins", "skills", "file-history", "tasks", "todos", "backups", "sessions"].map((d) => join(home, ".claude", d)), ...extra]
    .filter((p) => existsSync(p));
}

export function namespaceScript(replicate, out) {
  const nodeDir = dirname(NODE);
  const q = (s) => `'${s.replace(/'/g, "'\\''")}'`;
  return [
    "set -e",
    `mkdir -p ${WORK} ${NODE_MOUNT}`,
    `mount --bind ${q(replicate)} ${WORK}`,
    `mount --bind ${q(nodeDir)} ${NODE_MOUNT}`,
    ...hiddenPaths(out).map((p) => `mount -t tmpfs -o size=1g none ${q(p)}`),
    `cd ${WORK}`,
    `exec env PATH=${NODE_MOUNT}/bin:"$PATH" GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 claude "$@"`,
  ].join("\n");
}

export const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !DROP_ENV.test(k)));

export function startJob(out, { task: taskId, arm, rep }, { dry = false } = {}) {
  const task = TASKS[taskId];
  const dir = join(out, "runs", `${taskId}-${arm}-${rep}`);
  const replicate = buildReplicate(taskId, arm, join(out, "bases", taskId), join(dir, "my-personal-skills"));
  const base = git(replicate, "rev-parse", "HEAD").trim();
  const args = claudeArgs(task, arm, ARMS[arm].plugin ? sessionStartText(replicate) : "");
  const meta = { task: taskId, arm, rep, base, model: MODEL, maxTurns: MAX_TURNS, maxBudgetUsd: MAX_BUDGET_USD, start: new Date().toISOString() };
  writeFileSync(join(dir, "meta.json"), JSON.stringify(meta, null, 2));
  const env = childEnv();
  const script = namespaceScript(replicate, out);
  const cmd = ["unshare", "-m", "--propagation", "private", "sh", "-c", script, "sh", ...(dry ? ["--version"] : args)];
  return new Promise((done) => {
    const stdout = openSync(join(dir, "transcript.jsonl"), "w");
    const stderr = openSync(join(dir, "stderr.txt"), "w");
    const child = spawn(cmd[0], cmd.slice(1), { env, stdio: ["ignore", stdout, stderr] });
    child.on("close", (code) => {
      closeSync(stdout);
      closeSync(stderr);
      const result = lastResult(join(dir, "transcript.jsonl"));
      Object.assign(meta, { end: new Date().toISOString(), exit: code, ...result });
      writeFileSync(join(dir, "meta.json"), JSON.stringify(meta, null, 2));
      done(meta);
    });
  });
}

function lastResult(file) {
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const e = JSON.parse(lines[i]);
      if (e.type === "result") {
        return { subtype: e.subtype, costUsd: e.total_cost_usd, turns: e.num_turns, durationMs: e.duration_ms, isError: e.is_error };
      }
    } catch {}
  }
  return { subtype: "no-result" };
}

/** Rep 1 of every task and arm, in a shuffled order, then rep 2, and so on: no arm runs all its reps first. */
export function schedule(jobs, reps, seed) {
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const plan = [];
  for (let rep = 1; rep <= reps; rep++) {
    const round = jobs.map((j) => ({ ...j, rep }));
    for (let i = round.length - 1; i > 0; i--) {
      const k = Math.floor(rand() * (i + 1));
      [round[i], round[k]] = [round[k], round[i]];
    }
    plan.push(...round);
  }
  return plan;
}

async function main(argv) {
  const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
  const out = resolve(opt("--out"));
  const jobs = opt("--jobs")
    .split(";")
    .flatMap((part) => {
      const [task, arms] = part.split(":");
      return arms.split(",").map((arm) => ({ task, arm }));
    });
  const reps = Number(opt("--reps", "3"));
  const firstRep = Number(opt("--first-rep", "1"));
  const parallel = Number(opt("--parallel", "3"));
  const seed = Number(opt("--seed", "78"));
  const dry = argv.includes("--dry");
  if (!NODE) throw new Error("set ABLATION_NODE_BIN");
  mkdirSync(join(out, "runs"), { recursive: true });
  const plan = schedule(jobs, reps, seed).filter((j) => j.rep >= firstRep);
  writeFileSync(join(out, `plan-${Date.now()}.json`), JSON.stringify({ seed, parallel, plan }, null, 2));
  let next = 0;
  const worker = async () => {
    while (next < plan.length) {
      const job = plan[next++];
      const meta = await startJob(out, job, { dry });
      console.log(`${job.task}-${job.arm}-${job.rep}: exit ${meta.exit}, ${meta.subtype}, $${meta.costUsd ?? "?"}, ${meta.turns ?? "?"} turns`);
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) await main(process.argv.slice(2));
