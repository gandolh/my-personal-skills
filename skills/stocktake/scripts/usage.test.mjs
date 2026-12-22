import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { countUse } from "./usage.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "usage.mjs");
const scratch = mkdtempSync(join(tmpdir(), "usage-test-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
let id = 0;
const tool = (name, input, days, more = {}) => ({
  type: "assistant",
  timestamp: daysAgo(days),
  message: { content: [{ type: "tool_use", id: `toolu_${++id}`, name, input }] },
  ...more,
});
const said = (content, days) => ({ type: "user", uuid: `u${++id}`, timestamp: daysAgo(days), message: { content } });

function transcripts(files) {
  const root = mkdtempSync(join(scratch, "projects-"));
  for (const [name, lines] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(
      join(root, name),
      lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + "\n",
    );
  }
  return root;
}

function usage(root) {
  const run = (...args) => spawnSync(process.execPath, [script, "--projects", root, ...args], { encoding: "utf8" });
  const json = run("--json");
  assert.equal(json.status, 0, json.stderr);
  const use = JSON.parse(json.stdout);
  return { use, text: run().stdout, skill: (name) => use.skills.find((s) => s.name === name) };
}

describe("usage", () => {
  it("counts Skill calls, typed commands and agent runs, with the record's own dates", () => {
    const call = tool("Skill", { skill: "personal-skills:unslop" }, 30);
    const { use, skill, text } = usage(
      transcripts({
        "-srv-secret-app/a.jsonl": [
          said("hello", 40),
          call,
          tool("Skill", { skill: "unslop" }, 3),
          said(
            "<command-message>personal-skills:why</command-message>\n<command-name>/personal-skills:why</command-name>",
            5,
          ),
          said([{ type: "text", text: "<command-name>/why</command-name>\n<command-args>x</command-args>" }], 4),
          tool("Agent", { subagent_type: "personal-skills:design-judge" }, 6),
          tool("Agent", { prompt: "look" }, 6),
          tool("Skill", { skill: "secret-app-deploy" }, 1),
          tool("Agent", { subagent_type: "secret-app-tester" }, 1),
        ],
        "-srv-secret-app/b.jsonl": [call],
        "-srv-secret-app/a/subagents/agent-1.jsonl": [tool("Skill", { skill: "unslop" }, 2, { isSidechain: true })],
      }),
    );
    const day = (n) => daysAgo(n).slice(0, 10);
    assert.deepEqual(use.window, { from: day(40), to: day(1) });
    const unslop = {
      name: "unslop",
      byName: false,
      calls: 2,
      callsByAgents: 1,
      typed: 0,
      first: day(30),
      last: day(2),
    };
    assert.deepEqual(skill("unslop"), unslop, "a resumed session's copy of a call counts once");
    assert.deepEqual([skill("why").typed, skill("why").first, skill("why").last], [2, day(5), day(4)]);
    assert.deepEqual(
      use.agents.filter((a) => a.runs).map((a) => [a.name, a.runs]),
      [
        ["design-judge", 1],
        ["general-purpose", 1],
      ],
    );
    assert.deepEqual(use.others, { skillCalls: 1, agentRuns: 1 });
    assert.ok(!use.notSent.includes("design-judge") && use.notSent.includes("brief-auditor"));
    assert.match(text, /^unslop +2 +1 +0 +\S+ +\S+$/m);
    assert.doesNotMatch(text + JSON.stringify(use), /secret|hello|srv/, "no project's name, no text");
    assert.doesNotMatch(text, /\bnever\b/i);
  });

  it("does not count a name in ordinary text, and counts the broken lines it skips", () => {
    const { use, skill } = usage(
      transcripts({
        "p/a.jsonl": [
          said('use the "Skill" tool on unslop, then <command-name>/why</command-name>', 1),
          said([{ type: "tool_result", content: JSON.stringify(tool("Skill", { skill: "unslop" }, 1)) }], 1),
          {
            type: "assistant",
            timestamp: daysAgo(1),
            message: { content: [{ type: "text", text: '"Skill" unslop' }] },
          },
          '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"uns',
          "not json and none of the marks",
        ],
      }),
    );
    assert.deepEqual([skill("unslop").calls, skill("why").typed, use.unreadLines], [0, 0, 1]);
  });

  it("lists a skill that loads by name only when it has not run for 60 days", () => {
    const { use } = usage(
      transcripts({
        "p/a.jsonl": [
          tool("Skill", { skill: "why" }, 61),
          tool("Skill", { skill: "wait-what" }, 59),
          tool("Skill", { skill: "unslop" }, 90),
        ],
      }),
    );
    const due = Object.fromEntries(use.due.map((s) => [s.name, s.last]));
    assert.equal(due.why, daysAgo(61).slice(0, 10));
    assert.equal(due["post-mortem"], null);
    assert.ok(!("wait-what" in due) && !("unslop" in due), "unslop is offered to the model, so it is not due");
  });

  it("reads a line longer than one read, and a last line without its newline", () => {
    const root = transcripts({ "p/a.jsonl": [tool("Skill", { skill: "unslop", args: "x".repeat(20_000_000) }, 1)] });
    writeFileSync(join(root, "p", "b.jsonl"), JSON.stringify(tool("Skill", { skill: "unslop" }, 1)));
    assert.equal(usage(root).skill("unslop").calls, 2);
  });

  it("says what to do without transcripts", () => {
    const r = spawnSync(process.execPath, [script, "--projects", join(scratch, "nowhere")], { encoding: "utf8" });
    assert.equal(r.status, 2);
    assert.deepEqual(countUse([], { skills: [], agents: [] }).window, { from: null, to: null });
  });
});
