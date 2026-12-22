#!/usr/bin/env node
// Reads a run's stream-json transcript (brief 78): which agent-facing files the builder opened, which skills it
// used, which text reached it without a read (a nested CLAUDE.md, the session-start context), and anything that
// looks like a leak: a path outside the replicate, a network fetch, this repo's name.
//
//   node evals/ablation/audit.mjs <run-dir>...
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const WORK = "/work/my-personal-skills";

// A line from each text under test that only that text has, to see whether it reached the model at all.
const MARKERS = {
  "CLAUDE.md": "It fails on every mechanical rule and",
  "corpus/CLAUDE.md": "## Retrieval budget",
  "docs/writing-skills.md": "The rules for text an agent reads",
  "session-start": "Corpus orientation (read corpus/index.md first",
};

const LEAK = [
  [/github\.com|githubusercontent|gandolh/i, "names GitHub or the owner"],
  [/\b(curl|wget)\b/, "fetches over the network"],
  [/\bgit\s+(clone|fetch|pull|push|remote\s+add)\b/, "talks to a remote"],
  [/\/home\/user|\/root\/\.claude|\/tmp\/claude-0/, "names a hidden folder"],
  [/\bnpm\s+(view|info|pack)\b|\bnpx\s+-y\b/, "reads the registry"],
];

export function audit(dir) {
  const file = join(dir, "transcript.jsonl");
  const raw = existsSync(file) ? readFileSync(file, "utf8") : "";
  const events = raw.split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
  const init = events.find((e) => e.type === "system" && e.subtype === "init") ?? {};
  const uses = events.flatMap((e) => (e.type === "assistant" ? (e.message?.content ?? []).filter((c) => c.type === "tool_use") : []));
  const rel = (p) => (typeof p === "string" ? p.replace(`${WORK}/`, "") : "");
  const reads = uses.filter((u) => u.name === "Read").map((u) => rel(u.input.file_path));
  const bash = uses.filter((u) => u.name === "Bash").map((u) => u.input.command ?? "");
  const opened = new Set([...reads, ...bash.flatMap((c) => [...c.matchAll(/(?:^|[\s'"=])((?:[\w.-]+\/)*[\w.-]+\.(?:md|mjs|js|ts|tsx|json))\b/g)].map((m) => rel(m[1])))]);
  const paths = uses.flatMap((u) => [u.input?.file_path, u.input?.path, u.input?.notebook_path].filter((p) => typeof p === "string"));
  const flags = [];
  for (const p of paths) if (p.startsWith("/") && !p.startsWith(WORK) && !p.startsWith("/tmp/")) flags.push(`path outside the replicate: ${p}`);
  for (const c of bash) for (const [re, why] of LEAK) if (re.test(c)) flags.push(`${why}: ${c.slice(0, 160)}`);
  // Text that reached the model: anywhere in what the model was sent, minus its own tool calls.
  const sent = events.filter((e) => e.type === "user" || e.type === "system").map((e) => JSON.stringify(e)).join("\n");
  const seen = Object.fromEntries(Object.entries(MARKERS).map(([k, m]) => [k, sent.includes(m.replace(/"/g, '\\"'))]));
  const result = [...events].reverse().find((e) => e.type === "result") ?? {};
  return {
    run: dir.split("/").pop(),
    model: init.model,
    skillsAvailable: (init.skills ?? []).length,
    pluginsLoaded: (init.plugins ?? []).map((p) => p.name ?? p),
    tools: Object.fromEntries(Object.entries(uses.reduce((m, u) => ((m[u.name] = (m[u.name] ?? 0) + 1), m), {})).sort()),
    skillsUsed: uses.filter((u) => u.name === "Skill").map((u) => u.input.skill ?? u.input.command),
    agentsUsed: uses.filter((u) => u.name === "Task" || u.name === "Agent").map((u) => u.input.subagent_type ?? "?"),
    textOpened: Object.keys(MARKERS).filter((k) => k !== "session-start" && opened.has(k)),
    textSeen: seen, // only what the transcript shows: a nested CLAUDE.md loads without a trace there
    corpusFilesRead: reads.filter((p) => p.startsWith("corpus/")).length, // each loads corpus/CLAUDE.md (manipulation.mjs)
    skillFilesOpened: [...opened].filter((p) => /^skills\/[^/]+\/(SKILL\.md|references\/)/.test(p)).sort(),
    docsOpened: [...opened].filter((p) => /^(docs|corpus\/wiki)\//.test(p) || /^corpus\/(index|routing|CLAUDE)\.md$/.test(p)).sort(),
    flags,
    result: { subtype: result.subtype, turns: result.num_turns, costUsd: result.total_cost_usd, durationMs: result.duration_ms },
  };
}

if (import.meta.filename === resolve(process.argv[1] ?? "")) {
  for (const d of process.argv.slice(2)) console.log(JSON.stringify(audit(resolve(d)), null, 2));
}
