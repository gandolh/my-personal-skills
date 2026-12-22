#!/usr/bin/env node
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from "node:fs";
import { availableParallelism, homedir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { parseSkill } from "./measure.mjs";

const USAGE = "usage: node usage.mjs [--projects <transcript folder>] [--json]";
const PLUGIN = "personal-skills:";
const BUILT_IN = [
  "general-purpose",
  "Explore",
  "Plan",
  "fork",
  "claude",
  "claude-code-guide",
  "statusline-setup",
  "web-fetch",
];
const MARKS = ['"Skill"', "command-name", '"Agent"'].map((mark) => Buffer.from(mark));
const NEWLINE = 10;
const CHUNK = 8 * 1024 * 1024;
const STALE_DAYS = 60;

export function eventsIn(record) {
  const content = record?.message?.content;
  if (record?.type === "user") {
    const text = typeof content === "string" ? content : (content?.[0]?.type === "text" && content[0].text) || "";
    const typed =
      /^\s*(?:<command-message>[^<]*<\/command-message>\s*)?<command-name>\/?([^<\s]+)<\/command-name>/.exec(text);
    return typed ? [{ kind: "typed", name: typed[1], id: record.uuid }] : [];
  }
  if (record?.type !== "assistant" || !Array.isArray(content)) return [];
  return content.flatMap((part) => {
    if (part?.type !== "tool_use") return [];
    if (part.name === "Skill" && part.input?.skill)
      return [{ kind: "skill", name: String(part.input.skill), id: part.id }];
    if (part.name === "Agent")
      return [{ kind: "agent", name: part.input?.subagent_type ?? "general-purpose", id: part.id }];
    return [];
  });
}

export function readTranscript(file) {
  const found = { events: [], broken: 0, from: null, to: null };
  const inAgent = file.includes(`${sep}subagents${sep}`);
  const readLines = (text) => {
    for (const mark of MARKS) {
      for (let at = text.indexOf(mark); at >= 0;) {
        const start = text.lastIndexOf(NEWLINE, at) + 1;
        const next = text.indexOf(NEWLINE, at);
        const end = next < 0 ? text.length : next;
        const line = text.subarray(start, end);
        if (!MARKS.slice(0, MARKS.indexOf(mark)).some((earlier) => line.includes(earlier)))
          readLine(line.toString("utf8"));
        at = text.indexOf(mark, end);
      }
    }
  };
  const readLine = (line) => {
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      found.broken++;
      return;
    }
    const date = String(record?.timestamp ?? "").slice(0, 10);
    for (const event of eventsIn(record))
      found.events.push({ ...event, date, agent: inAgent || record.isSidechain === true });
  };
  const readDates = (text) => {
    const stamp = Buffer.from('"timestamp":"');
    const day = (at) => (at < 0 ? null : text.toString("utf8", at + stamp.length, at + stamp.length + 10));
    found.from ??= day(text.indexOf(stamp));
    found.to = day(text.lastIndexOf(stamp)) ?? found.to;
  };

  const fd = openSync(file, "r");
  try {
    let buffer = Buffer.allocUnsafe(CHUNK);
    let kept = 0;
    for (;;) {
      if (kept === buffer.length) buffer = Buffer.concat([buffer, Buffer.allocUnsafe(buffer.length)]);
      const size = readSync(fd, buffer, kept, buffer.length - kept, null);
      const filled = buffer.subarray(0, kept + size);
      const whole = size ? filled.lastIndexOf(NEWLINE) + 1 : filled.length;
      const lines = filled.subarray(0, whole);
      if (whole) {
        readDates(lines);
        readLines(lines);
      }
      if (!size) break;
      buffer.copy(buffer, 0, whole, filled.length);
      kept = filled.length - whole;
    }
  } finally {
    closeSync(fd);
  }
  return found;
}

function readAll(files) {
  const queue = files.map((path) => ({ path, size: statSync(path).size })).sort((a, b) => b.size - a.size);
  const workers = Math.min(4, availableParallelism(), queue.length);
  const results = [];
  const run = () =>
    new Promise((done, fail) => {
      const worker = new Worker(fileURLToPath(import.meta.url));
      const next = () => worker.postMessage(queue.shift()?.path ?? null);
      worker.on("message", (result) => {
        results.push(result);
        next();
      });
      worker.on("error", fail);
      worker.on("exit", done);
      next();
    });
  return Promise.all(Array.from({ length: workers }, run)).then(() => results);
}

export function library(root) {
  const skills = readdirSync(join(root, "skills"))
    .filter((name) => existsSync(join(root, "skills", name, "SKILL.md")))
    .map((name) => {
      const { disableModelInvocation } = parseSkill(readFileSync(join(root, "skills", name, "SKILL.md"), "utf8"));
      return { name, byName: disableModelInvocation };
    });
  const agents = ["agents", "agent-sources"]
    .map((folder) => join(root, folder))
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder).filter((f) => f.endsWith(".md")))
    .map((f) => basename(f, ".md"));
  return { skills, agents };
}

export function countUse(results, { skills, agents }, today = new Date()) {
  const own = (name) => (name.startsWith(PLUGIN) ? name.slice(PLUGIN.length) : name);
  const row = (name, more) => [name, { name, ...more, first: null, last: null }];
  const bySkill = new Map(
    skills.map(({ name, byName }) => row(name, { byName, calls: 0, callsByAgents: 0, typed: 0 })),
  );
  const byAgent = new Map([
    ...agents.map((name) => row(name, { library: true, runs: 0 })),
    ...BUILT_IN.map((name) => row(name, { library: false, runs: 0 })),
  ]);
  const others = { skillCalls: 0, agentRuns: 0 };
  const seen = new Set();
  for (const event of results.flatMap((r) => r.events)) {
    if (event.id && seen.has(event.id)) continue;
    seen.add(event.id);
    const found = (event.kind === "agent" ? byAgent : bySkill).get(own(event.name));
    if (!found) {
      if (event.kind === "agent") others.agentRuns++;
      else if (event.kind === "skill") others.skillCalls++;
      continue;
    }
    if (event.kind === "agent") found.runs++;
    else if (event.kind === "typed") found.typed++;
    else found[event.agent ? "callsByAgents" : "calls"]++;
    if (!event.date) continue;
    if (!found.first || event.date < found.first) found.first = event.date;
    if (!found.last || event.date > found.last) found.last = event.date;
  }
  const dates = results
    .flatMap((r) => [r.from, r.to, ...r.events.map((e) => e.date)])
    .filter((d) => /^\d{4}-\d\d-\d\d$/.test(d ?? ""));
  const window = { from: dates.toSorted()[0] ?? null, to: dates.toSorted().at(-1) ?? null };
  const stale = new Date(today.getTime() - STALE_DAYS * 86_400_000).toISOString().slice(0, 10);
  return {
    window,
    transcripts: results.length,
    unreadLines: results.reduce((sum, r) => sum + r.broken, 0),
    skills: [...bySkill.values()],
    agents: [...byAgent.values()].filter((a) => a.library || a.runs),
    others,
    due: [...bySkill.values()].filter((s) => s.byName && !(s.last >= stale)).map(({ name, last }) => ({ name, last })),
    notSent: [...byAgent.values()].filter((a) => a.library && !a.runs).map((a) => a.name),
  };
}

function report(use) {
  const table = (rows) =>
    rows.map((row) => row.map((cell, k) => (k ? String(cell).padStart(12) : String(cell).padEnd(32))).join(""));
  const most = (key) => (a, b) => key(b) - key(a) || a.name.localeCompare(b.name);
  const uses = (s) => s.calls + s.callsByAgents + s.typed;
  const used = use.skills.filter(uses).toSorted(most(uses));
  const sent = use.agents.filter((a) => a.runs).toSorted(most((a) => a.runs));
  const names = (list) => list.join(", ") || "none";
  return [
    `window: ${use.window.from ?? "?"} to ${use.window.to ?? "?"}, ${use.transcripts} transcripts. Older ones are deleted, so a zero only means not in the window.`,
    "",
    ...table([
      ["skill", "called", "by agents", "typed", "first", "last"],
      ...used.map((s) => [s.name, s.calls, s.callsByAgents, s.typed, s.first ?? "?", s.last ?? "?"]),
    ]),
    `Not in the window: ${names(use.skills.filter((s) => !uses(s)).map((s) => s.name))}`,
    "",
    ...table([["agent", "runs", "first", "last"], ...sent.map((a) => [a.name, a.runs, a.first ?? "?", a.last ?? "?"])]),
    "",
    `Due (loads by name only, no run for ${STALE_DAYS} days): ${names(use.due.map((s) => `${s.name} (${s.last ?? "not in the window"})`))}`,
    `This library's agents with no run in the window: ${names(use.notSent)}`,
    `Not this library's: ${use.others.skillCalls} Skill calls, ${use.others.agentRuns} agent runs. ${use.unreadLines} broken lines skipped.`,
  ].join("\n");
}

async function main(argv) {
  const args = [...argv];
  const json = args.includes("--json") && args.splice(args.indexOf("--json"), 1).length > 0;
  let projects = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  if (args[0] === "--projects" && args[1]) projects = resolve(args.splice(0, 2)[1]);
  if (args.length) {
    console.error(USAGE);
    return 2;
  }
  if (!existsSync(projects)) {
    console.error("no transcript folder; name it with --projects");
    return 2;
  }
  const files = readdirSync(projects, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".jsonl"))
    .map((entry) => join(entry.parentPath, entry.name));
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  const use = countUse(await readAll(files), library(root));
  console.log(json ? JSON.stringify(use, null, 2) : report(use));
  return 0;
}

if (!isMainThread) {
  parentPort.on("message", (path) =>
    path === null ? parentPort.close() : parentPort.postMessage(readTranscript(path)),
  );
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
