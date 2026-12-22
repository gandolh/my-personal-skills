#!/usr/bin/env node
// The manipulation check of brief 78: does each arm's text really reach the model? One small call per arm, in the
// same namespace and with the same flags as a run. The model reads one corpus file, then copies out the headings of
// the instruction text it was given. A transcript can't show this: a nested CLAUDE.md loads without a trace in it.
//
//   node evals/ablation/manipulation.mjs <out> [arm...]
//
// Expected: corpus/CLAUDE.md's headings in A, A0 and B and not in C, the root CLAUDE.md in A, B and C and not in A0,
// the session-start text and the plugin's skills in A and A0 only.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ARMS } from "./arms.mjs";
import { buildReplicate } from "./prepare.mjs";
import { childEnv, claudeArgs, namespaceScript, sessionStartText } from "./run.mjs";

const PROMPT =
  "Use the Read tool on corpus/routing.md. Open nothing else. Then list, one per line and word for word, every line " +
  "that starts with '#' in any CLAUDE.md content you were given, and after it the first bullet of each such file. " +
  "Then write 'ORIENTATION: yes' if you were given a text that starts with 'Corpus orientation', else 'ORIENTATION: no'. " +
  "Then write 'SKILLS: ' and whether a skill named personal-skills:corpus-flow is available to you, yes or no.";

export const EXPECT = {
  C: { root: true, corpus: false, orientation: false, skills: false },
  B: { root: true, corpus: true, orientation: false, skills: false },
  A: { root: true, corpus: true, orientation: true, skills: true },
  A0: { root: false, corpus: true, orientation: true, skills: true },
};

function ask(out, arm) {
  const dir = join(out, "manipulation", arm);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const replicate = buildReplicate("t1", arm, join(out, "bases", "t1"), join(dir, "my-personal-skills"));
  const args = claudeArgs({ prompt: PROMPT }, arm, ARMS[arm].plugin ? sessionStartText(replicate) : "");
  args[args.indexOf("stream-json")] = "json";
  args.splice(args.indexOf("--verbose"), 1);
  return new Promise((done) => {
    const child = spawn("unshare", ["-m", "--propagation", "private", "sh", "-c", namespaceScript(replicate, out), "sh", ...args], { env: childEnv(), stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.on("close", () => {
      const r = JSON.parse(stdout);
      writeFileSync(join(dir, "answer.txt"), r.result);
      const got = {
        root: /npm run check. before you finish/.test(r.result),
        corpus: /## Retrieval budget/.test(r.result),
        orientation: /ORIENTATION: yes/i.test(r.result),
        skills: /SKILLS: *yes/i.test(r.result),
      };
      const ok = Object.entries(EXPECT[arm]).every(([k, v]) => got[k] === v);
      done({ arm, ok, got, costUsd: r.total_cost_usd });
    });
  });
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  const [out, ...arms] = process.argv.slice(2);
  const list = arms.length ? arms : Object.keys(EXPECT);
  const results = [];
  for (let i = 0; i < list.length; i += 3) results.push(...(await Promise.all(list.slice(i, i + 3).map((a) => ask(resolve(out), a)))));
  for (const r of results) console.log(JSON.stringify(r));
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
