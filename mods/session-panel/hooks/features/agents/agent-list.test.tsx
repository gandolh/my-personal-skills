import type { AgentInfo, On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";
import { mainState } from "./agent-groups";
import { ago } from "./agent-texts";
import { agentTree, flatten, nodeDuration } from "./agent-tree";
import type { AgentNode } from "./agent-tree";

import type { AgentRun } from "../../../types";
import { SURFACES, paneOf, tabRow } from "../../../tests/support";

const NOW = Date.parse("2026-12-22T10:00:00Z");

const TRANSCRIPT = "/logs/s1.jsonl";

const FOLDER = "/logs/s1/subagents";

const PANE = paneOf(90, 60);

type Drawn = {
  type?: string;
  props?: Record<string, unknown>;
  children?: unknown[];
};

function info(id: string, status: AgentInfo["status"], startTime: number, parentId?: string): AgentInfo {
  return {
    id,
    type: "general-purpose",
    description: `Task ${id}`,
    status,
    kind: "local_agent",
    taskStatus: "running",
    label: `Task ${id}`,
    startTime,
    cwd: "/repo",
    tokenCount: 0,
    tokenSamples: [],
    hasRow: true,
    ...(parentId === undefined ? {} : { parentId }),
  };
}

function endedRun(id: string, startedAt: number, endedAt: number): AgentRun {
  return {
    id,
    parentId: "",
    description: `Task ${id}`,
    type: "general-purpose",
    model: "claude-opus-5-6",
    prompt: "",
    isPromptCut: false,
    report: "",
    isReportCut: false,
    outcome: "completed",
    tokens: 0,
    startedAt,
    endedAt,
  };
}

function listAgents(on: On, agents: () => AgentInfo[]) {
  on("agent.list", () => ({ value: agents() }));
}

function nodesOf(tree: unknown): Drawn[] {
  if (Array.isArray(tree)) {
    return tree.flatMap(nodesOf);
  }
  if (typeof tree !== "object" || tree === null) {
    return [];
  }
  const node = tree as Drawn;
  return [node, ...nodesOf(node.children ?? [])];
}

function textOf(tree: unknown): string {
  if (typeof tree === "string") {
    return tree;
  }
  if (Array.isArray(tree)) {
    return tree.map(textOf).join("");
  }
  if (typeof tree !== "object" || tree === null) {
    return "";
  }
  return textOf((tree as Drawn).children ?? []);
}

function textNode(tree: unknown, text: string): Drawn | undefined {
  return nodesOf(tree).find((node) => node.type === "Text" && textOf(node).trim() === text);
}

function titles(nodes: readonly AgentNode[]): string[] {
  return flatten(nodes).map((node) => node.id);
}

async function startSession($: Engine) {
  await $.session.start({ cwd: "/", surface: "terminal", isInteractive: true });
}

function engine(on: On) {
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("ui.invalidate", () => ({ value: undefined }));
}

function entry(name: string, mtimeMs: number) {
  return { name, kind: "file" as const, size: 10, mtimeMs, isLink: false };
}

function savedText(path: string): string {
  if (path.endsWith("agent-p1.meta.json")) {
    return '{"agentType":"brief-builder","description":"Build it","model":"opus","finished":true}';
  }
  if (path.endsWith("agent-c1.meta.json")) {
    return '{"agentType":"Explore","description":"Review it","parentAgentId":"p1","finished":true}';
  }
  return `{"timestamp":"${new Date(NOW - 100_000).toISOString()}"}\n`;
}

test("agents come first: the pane opens on them, and outside the terminal their tab has key 1", async ($, on) => {
  mock.clock(on, { now: NOW });
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    expect(textOf(await ui.drawn())).toMatch(/Idle 1○ ?Main conversation/);
    expect(textOf(await ui.drawn())).not.toContain("No agents yet");
    const { labels, chosen } = await tabRow(ui);
    expect([labels[0], chosen]).toEqual(["Agents", "Agents"]);
    if (surface !== "terminal") {
      expect((await ui.find({ key: "tab:agents" }))?.props).toMatchObject({ hotkey: "1" });
    }
    await ui.unmount();
  }
});

test("an active agent has an orange dot and full text, an ended one is muted", async ($, on) => {
  mock.clock(on, { now: NOW });
  listAgents(on, () => [
    info("busy", "running", NOW - 5000),
    info("over", "completed", NOW - 9000),
    info("broken", "failed", NOW - 9500),
  ]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const tree = await ui.drawn();
    const orange = nodesOf(tree).filter((node) => node.type === "Text" && node.props?.color === "claude");
    expect(orange.map((node) => textOf(node).trim())).toEqual(["Working", "●"]);
    expect(textNode(tree, "✓")?.props?.color).toBe("success");
    expect(textNode(tree, "Task busy")?.props?.dimColor ?? false).toBe(false);
    expect(textNode(tree, "Task over")?.props?.dimColor).toBe(true);
    expect(textNode(tree, "Task broken")?.props?.dimColor).toBe(true);
    expect(textNode(tree, "✗")?.props?.color).toBe("error");
    await ui.unmount();
  }
});

test("an agent's page has the mark and the colour of its row", async ($, on) => {
  mock.clock(on, { now: NOW });
  listAgents(on, () => [
    info("busy", "running", NOW - 5000),
    info("over", "completed", NOW - 9000),
    info("broken", "failed", NOW - 9500),
    info("quiet", "killed", NOW - 9900),
  ]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    for (const [id, mark, color] of [
      ["busy", "●", "claude"],
      ["over", "✓", "success"],
      ["broken", "✗", "error"],
      ["quiet", "○", "subtle"],
    ]) {
      await ui.press({ key: `agent:${id}` });
      const head = nodesOf(await ui.drawn()).find((node) => textOf(node) === `${mark} Task ${id}`);
      expect([id, nodesOf(head).find((node) => textOf(node) === `${mark} `)?.props?.color]).toEqual([id, color]);
      await ui.press({ key: "agents:back" });
    }
    await ui.unmount();
  }
});

test("a page's list of calls says how many there are, and how many it shows of more", async ($, on) => {
  mock.clock(on, { now: NOW });
  on("tool.call", () => ({ result: "ok", text: "ok" }));
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: "agent:main" });
  const heading = async () => (await ui.find({ key: "agent:recent" }))?.text;
  for (const count of ["1", "2"]) {
    await $.tool.call({ tool: "Bash", command: "git status" });
    expect(await heading()).toBe(`▾ Calls  ${count}`);
  }
  for (let call = 3; call <= 9; call += 1) {
    await $.tool.call({ tool: "Bash", command: "git status" });
  }
  expect(await heading()).toBe("▾ Calls  8 of 9");
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("agents stand in groups by state, and one started by another agent says so", async ($, on) => {
  mock.clock(on, { now: NOW });
  listAgents(on, () => [
    info("parent", "completed", NOW - 9000),
    info("child", "running", NOW - 5000, "parent"),
    info("grandchild", "waiting", NOW - 4000, "child"),
    info("broken", "failed", NOW - 1000),
  ]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const drawn = textOf(await ui.drawn());
    const order = [
      "Working 2",
      "Task child",
      "by Task parent",
      "Task grandchild",
      "waits for its agents",
      "Failed 1",
      "Task broken",
      "Done 1",
      "Task parent",
      "Idle 1",
      "Main conversation",
    ];
    const places = order.map((text, index) => drawn.indexOf(text, index > 7 ? drawn.indexOf("Done 1") : 0));
    expect(places.every((place) => place >= 0)).toBe(true);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(drawn).not.toContain("by Task child");
    await ui.unmount();
  }
});

test("a long list of ended agents shows five, and the rest on a press", async ($, on) => {
  mock.clock(on, { now: NOW });
  listAgents(on, () => Array.from({ length: 8 }, (_, index) => info(`n${index}`, "completed", NOW - index * 1000)));
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const count = async () => (textOf(await ui.drawn()).match(/Task n/g) ?? []).length;
  expect(await count()).toBe(5);
  expect(textOf(await ui.drawn())).toContain("Done 8");
  await ui.press({ key: "agents:all:done" });
  expect(await count()).toBe(8);
  await ui.press({ key: "agents:all:done" });
  await ui.unmount();
});

test("the main conversation needs you while it waits, or while questions are open", () => {
  const waits = { status: "waiting", waitingFor: "permission prompt" } as const;
  expect(mainState(waits, 0)).toEqual({
    group: "needs",
    line: "Asks for your permission",
  });
  expect(mainState({ status: "busy" }, 2).group).toBe("working");
  expect(mainState({ status: "idle" }, 2)).toEqual({
    group: "needs",
    line: "2 open questions",
    tab: "questions",
  });
  expect(mainState({ status: "idle" }, 0).group).toBe("idle");
});

test("a time since the end reads in one unit", () => {
  expect([9000, 125_000, 7_300_000, 200_000_000].map(ago)).toEqual(["9s ago", "2m ago", "2h ago", "2d ago"]);
});

test("a clock that runs shows whole seconds, and one that ended keeps its tenths", () => {
  const timeAfter = (ms: number, status: AgentInfo["status"], run?: AgentRun) =>
    agentTree(run === undefined ? {} : { [run.id]: run }, [info("a1", status, NOW - ms)]).map((node) =>
      nodeDuration(node, NOW),
    )[0];
  expect([164, 999, 12_900, 59_999].map((ms) => timeAfter(ms, "running"))).toEqual(["0s", "0s", "12s", "59s"]);
  expect([65_400, 3_725_000].map((ms) => timeAfter(ms, "running"))).toEqual(["1m 5s", "1h 2m"]);
  // The clock of the computer can step back.
  expect(timeAfter(-300, "waiting")).toBe("0s");
  expect(timeAfter(35_600, "completed", endedRun("a1", NOW - 35_600, NOW))).toBe("35.6s");
  expect(timeAfter(500, "completed", endedRun("a1", NOW - 500, NOW - 336))).toBe("164ms");
});

test("active branches come first, then the newest", () => {
  const tree = agentTree({}, [
    info("old", "completed", 1),
    info("holder", "completed", 2),
    info("held", "running", 3, "holder"),
    info("new", "completed", 4),
    info("idle", "idle", 5),
  ]);
  expect(titles(tree)).toEqual(["holder", "held", "idle", "new", "old"]);
});

test("an agent that left the list with no report is stopped, not active for ever", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  engine(on);
  let listed = [info("a1", "running", NOW)];
  listAgents(on, () => listed);
  on("session.id", () => ({ value: "s1" }));
  on("agent.spawn", () => ({ model: "claude-opus-5-6", agentId: "a1" }));
  await startSession($);
  await $.agent.spawn({
    tool_use_id: "",
    provider: { plugin: "engine", tier: "core" },
    parentModel: "claude-opus-5-6",
    background: true,
    fork: false,
    prompt: "Wait.",
    description: "Task a1",
    subagentType: "general-purpose",
  });
  await clock.advance(20_000);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(textOf(await ui.drawn())).toContain("● Task a1");
  listed = [];
  await clock.advance(6000);
  expect(textOf(await ui.drawn())).toContain("○ Task a1");
  await ui.press({ key: "agent:a1" });
  expect(textOf(await ui.drawn())).toContain("Stopped · general-purpose");
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("an agent's report ends its run with the time it took and how it ended", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  engine(on);
  listAgents(on, () => []);
  on("agent.report", (_$, e) => ({ text: e.text }));
  const ids = ["ok", "bad"];
  on("agent.spawn", () => ({
    model: "claude-opus-5-6",
    agentId: ids.shift() ?? "spare",
  }));
  for (const id of ["ok", "bad"]) {
    await $.agent.spawn({
      tool_use_id: "",
      provider: { plugin: "engine", tier: "core" },
      parentModel: "claude-opus-5-6",
      background: true,
      fork: false,
      prompt: "Work.",
      description: `Task ${id}`,
      subagentType: "general-purpose",
    });
  }
  await clock.advance(2000);
  for (const [agentId, status] of [
    ["ok", "completed"],
    ["bad", "failed"],
  ] as const) {
    await $.agent.report({
      agentId,
      status,
      subagentType: "general-purpose",
      provider: { plugin: "engine", tier: "core" },
      text: "Hi.",
    });
  }
  await clock.advance(60_000);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const drawn = textOf(await ui.drawn());
  expect(drawn).toContain("✓ Task ok1m ago");
  expect(drawn).toContain("✗ Task bad1m ago  Hi.");
  for (const id of ["ok", "bad"]) {
    await ui.press({ key: `agent:${id}` });
    expect(textOf(await ui.drawn())).toContain("2.0s · ");
    await ui.press({ key: "agents:back" });
  }
  await ui.unmount();
});

test("a resumed session gets its earlier agents back from its files", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  engine(on);
  listAgents(on, () => []);
  on("session.id", () => ({ value: "s1" }));
  on("session.info", (_$, _e, _next) => ({
    value: { transcriptPath: TRANSCRIPT },
  }));
  on("fs.exists", (_$, e) => ({ value: e.path === FOLDER }));
  on("fs.list", () => ({
    value: [
      entry("agent-p1.meta.json", NOW - 100_000),
      entry("agent-p1.jsonl", NOW - 40_000),
      entry("agent-c1.meta.json", NOW - 90_000),
      entry("agent-c1.jsonl", NOW - 60_000),
      entry("model-calls", NOW),
    ],
  }));
  on("fs.read", (_$, e) => ({ value: savedText(e.path) }));
  await startSession($);
  await clock.advance(6000);

  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const drawn = textOf(await ui.drawn());
  expect(drawn).toMatch(/Done 2✓ Build it.*✓ Review it/);
  expect(drawn).not.toContain("by Build it");
  await ui.press({ key: "agent:p1" });
  expect(textOf(await ui.drawn())).toContain("1m 0s · ");
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("agents already running when the mod loads end with their report, not as stopped", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  engine(on);
  let listed = [info("c1", "running", NOW - 100_000)];
  listAgents(on, () => listed);
  on("session.id", () => ({ value: "s1" }));
  on("session.info", () => ({
    value: { transcriptPath: TRANSCRIPT },
  }));
  on("fs.exists", () => ({ value: true }));
  on("fs.list", () => ({
    value: [entry("agent-c1.meta.json", NOW), entry("agent-c1.jsonl", NOW)],
  }));
  on("fs.read", (_$, e) => ({ value: savedText(e.path) }));
  on("agent.report", (_$, e) => ({ text: e.text }));
  await startSession($);
  await clock.advance(6000);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(textOf(await ui.drawn())).toContain("● Review it");
  await $.agent.report({
    agentId: "c1",
    status: "completed",
    subagentType: "Explore",
    provider: { plugin: "engine", tier: "core" },
    text: "Fine.",
  });
  listed = [];
  await clock.advance(6000);
  expect(textOf(await ui.drawn())).toContain("✓ Review it");
  await ui.press({ key: "agent:c1" });
  const page = textOf(await ui.drawn());
  expect(page).toContain("Done · Explore");
  expect(page).toContain("1m 46s");
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});
