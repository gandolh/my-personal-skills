import type { AgentInfo, On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import type { DrawnElement } from "../../../tests/support";
import {
  SURFACES,
  answerTools,
  drawnElements,
  drawnText,
  keptFromBefore,
  listedAgent,
  paneOf,
  spawnInput,
} from "../../../tests/support";

const NOW = Date.parse("2026-12-23T10:00:00Z");

const TERMINAL = { ...paneOf(44, 30), surface: "terminal" } as const;

type Told = { id: string; status?: "completed" | "failed" | "stopped"; text?: string; parentId?: string };

/** Agents of one type that ran for 35.6 seconds, each with what it reported, and then `quietFor` of nothing. */
async function runAgents($: Engine, on: On, told: readonly Told[], quietFor = 0, resumed: readonly string[] = []) {
  const clock = mock.clock(on, { now: NOW });
  answerTools(on);
  on("agent.report", (_$, e) => ({ text: e.text }));
  const ids = [...told.map(({ id }) => id), ...resumed];
  on("agent.spawn", () => ({ model: "claude-haiku-5-5", agentId: ids.shift() ?? "spare" }));
  for (const { id, parentId } of told) {
    const parent = parentId === undefined ? {} : { parentAgentId: parentId };
    await $.agent.spawn(
      spawnInput({
        prompt: `Look at every page of ${id}.`,
        description: `Check the ${id}`,
        subagentType: "general-purpose",
        ...parent,
      }),
    );
  }
  await clock.advance(35_600);
  for (const { id, status, text } of told) {
    if (status !== undefined) {
      await $.agent.report({
        agentId: id,
        status,
        subagentType: "general-purpose",
        provider: { plugin: "engine", tier: "core" },
        text: text ?? "",
      });
    }
  }
  await clock.advance(quietFor);
  return clock;
}

function withKey(tree: unknown, key: string): DrawnElement | undefined {
  return drawnElements(tree).find(({ props }) => props?.key === key);
}

/** What each line of an agent's block reads. */
function blockLines(tree: unknown, id: string): string[] {
  const [block] = drawnElements(withKey(tree, `agent:${id}`)?.children);
  return (block?.children ?? []).map(drawnText).filter((line) => line !== "");
}

/** Where each text stands in the drawing, from the top; -1 for one that is not there. */
function placesOf(tree: unknown, texts: readonly string[]): number[] {
  const drawn = drawnText(tree);
  return texts.map((text) => drawn.indexOf(text));
}

function expectOrder(tree: unknown, texts: readonly string[]) {
  const places = placesOf(tree, texts);
  expect(places.filter((place) => place < 0)).toEqual([]);
  expect(places).toEqual([...places].sort((a, b) => a - b));
}

test("an agent that is done takes one row: its mark, its name and how long ago it ended", async ($, on) => {
  await runAgents($, on, [{ id: "soup recipe", status: "completed", text: "The soup is fine." }], 41_000);
  const ui = await $.ui.mount(TERMINAL);
  const tree = await ui.drawn();
  expect(blockLines(tree, "soup recipe")).toEqual(["✓ Check the soup recipe41s ago"]);
  const row = drawnElements(withKey(tree, "agent:soup recipe"));
  const title = row.find((element) => element.type === "Text" && drawnText(element) === "Check the soup recipe");
  // Fresh, so it is not dim. Only an agent at work is bold.
  expect([title?.props?.bold ?? false, title?.props?.dimColor ?? false]).toEqual([false, false]);
  await ui.unmount();
});

test("an agent at work keeps its three lines, and its name is bold", async ($, on) => {
  mock.clock(on, { now: NOW });
  on("agent.list", () => ({
    value: [
      listedAgent({ id: "a1", description: "Check the soup", label: "sleep 100", startTime: NOW - 13_000 }),
      listedAgent({ id: "a2", description: "Check the bread", status: "waiting", startTime: NOW - 14_000 }),
    ],
  }));
  const ui = await $.ui.mount(TERMINAL);
  const tree = await ui.drawn();
  expect(blockLines(tree, "a1")).toEqual(["● Check the soup13s", "  general-purpose", "  sleep 100"]);
  expect(blockLines(tree, "a2")).toEqual(["● Check the bread14s", "  general-purpose · waits for its agents"]);
  const title = drawnElements(withKey(tree, "agent:a1")).find((element) => drawnText(element) === "Check the soup");
  expect(title?.props?.bold).toBe(true);
  await ui.unmount();
});

test("the main conversation keeps the line that counts its calls, also at rest", async ($, on) => {
  mock.clock(on, { now: NOW });
  answerTools(on);
  await $.tool.call({ tool: "Bash", command: "ls" });
  const ui = await $.ui.mount(TERMINAL);
  expect(blockLines(await ui.drawn(), "main")).toEqual(["○ Main conversation", "  1 call"]);
  await ui.unmount();
});

test("an agent that failed or was stopped has a second row that says why, when it told", async ($, on) => {
  await runAgents($, on, [
    { id: "door", status: "failed", text: "\nThe door is locked.\nI tried twice." },
    { id: "window", status: "failed" },
    { id: "lamp", status: "stopped", text: "Stopped by the person." },
    { id: "chair", status: "stopped" },
  ]);
  const ui = await $.ui.mount(TERMINAL);
  const tree = await ui.drawn();
  expect(blockLines(tree, "door")).toEqual(["✗ Check the door0s ago", "  The door is locked."]);
  expect(blockLines(tree, "window")).toEqual(["✗ Check the window0s ago"]);
  expect(blockLines(tree, "lamp")).toEqual(["○ Check the lamp0s ago", "  Stopped by the person."]);
  expect(blockLines(tree, "chair")).toEqual(["○ Check the chair0s ago"]);
  await ui.unmount();
});

test("outside the terminal an ended agent's card keeps its type, model and run time", async ($, on) => {
  await runAgents($, on, [{ id: "soup", status: "completed", text: "Fine." }]);
  for (const surface of ["vscode", "desktop", "mobile"] as const) {
    const ui = await $.ui.mount({ ...TERMINAL, surface });
    expect(drawnText(await ui.drawn())).toContain("general · Haiku 5.5 · ran 35.6s");
    await ui.unmount();
  }
});

test("the page of an agent that ended starts with its report and ends with its prompt", async ($, on) => {
  await runAgents($, on, [
    { id: "kitchen", status: "completed", text: "Two pans are missing." },
    { id: "stove", status: "completed", text: "Clean.", parentId: "kitchen" },
  ]);
  await $.tool.call({ tool: "Bash", command: "ls pans", agentId: "kitchen" });
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...TERMINAL, surface });
    await ui.press({ key: "agent:kitchen" });
    const tree = await ui.drawn();
    expectOrder(tree, [
      "Check the kitchen",
      "Done · general-purpose · Haiku 5.5",
      "35.6s",
      "Report",
      "Two pans are missing.",
      "Calls",
      "ls pans",
      "Agents",
      "Check the stove",
      "Prompt",
    ]);
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
});

test("the facts stand right under the name, with no blank row between them", async ($, on) => {
  await runAgents($, on, [{ id: "soup", status: "completed", text: "Fine." }]);
  const ui = await $.ui.mount(TERMINAL);
  await ui.press({ key: "agent:soup" });
  const head = drawnElements(await ui.drawn()).find((element) => {
    const text = drawnText(element);
    return text.startsWith("‹ Back") && text.endsWith("0 calls");
  });
  expect(head?.props?.gap ?? 0).toBe(0);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("the prompt is a fold that starts closed, and other surfaces show it", async ($, on) => {
  await runAgents($, on, [{ id: "soup", status: "completed", text: "Fine." }]);
  const ui = await $.ui.mount(TERMINAL);
  await ui.press({ key: "agent:soup" });
  const fold = async () => (await ui.find({ key: "prompt:open" }))?.text.trim();
  expect(await fold()).toBe("▸ Prompt");
  expect(drawnText(await ui.drawn())).not.toContain("Look at every page");
  await ui.press({ key: "prompt:open" });
  expect(await fold()).toBe("▾ Prompt");
  expect(drawnText(await ui.drawn())).toContain("Look at every page of soup.");
  await ui.press({ key: "prompt:open" });
  expect(await fold()).toBe("▸ Prompt");
  expect(drawnText(await ui.drawn())).not.toContain("Look at every page");
  // A page that is opened again starts with it closed.
  await ui.press({ key: "prompt:open" });
  await ui.press({ key: "agents:back" });
  await ui.press({ key: "agent:soup" });
  expect(await fold()).toBe("▸ Prompt");
  await ui.unmount();

  const other = await $.ui.mount({ ...TERMINAL, surface: "vscode" });
  expect(drawnText(await other.drawn())).toContain("PromptLook at every page of soup.");
  await other.press({ key: "agents:back" });
  await other.unmount();
});

test("an open prompt shows 8 rows and a button for the rest, which has no key", async ($, on) => {
  mock.clock(on, { now: NOW });
  on("agent.spawn", () => ({ model: "claude-haiku-5-5", agentId: "a1" }));
  const prompt = Array.from({ length: 12 }, (_, index) => `Page ${index + 1}.`).join("\n");
  await $.agent.spawn(spawnInput({ prompt, description: "Read the pages", subagentType: "Explore" }));
  const ui = await $.ui.mount(TERMINAL);
  await ui.press({ key: "agent:a1" });
  expect(await ui.find({ key: "agent:prompt" })).toBeUndefined();
  await ui.press({ key: "prompt:open" });
  const shown = async () => (await ui.find({ type: "Text", text: /^Page 1\./ }))?.text.split("\n");
  expect(await shown()).toEqual([...prompt.split("\n").slice(0, 7), "Page 8.…"]);
  const rest = await ui.find({ key: "agent:prompt" });
  expect([rest?.text, rest?.props.hotkey]).toEqual(["Show all", undefined]);
  await ui.press({ key: "agent:prompt" });
  expect(await shown()).toEqual(prompt.split("\n"));
  await ui.press({ key: "agent:prompt" });
  expect(await shown()).toHaveLength(8);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("the page of an agent at work has its calls first and no report, also after a resume", async ($, on) => {
  const clock = await runAgents($, on, [{ id: "soup", status: "completed", text: "Too salty." }], 0, ["soup"]);
  await clock.advance(5000);
  await $.agent.spawn(
    spawnInput({
      prompt: "Taste it again.",
      description: "",
      subagentType: "general-purpose",
      resume: { agentId: "soup" },
    }),
  );
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...TERMINAL, surface });
    await ui.press({ key: "agent:soup" });
    const tree = await ui.drawn();
    expectOrder(tree, ["Check the soup", "Working · general-purpose", "Calls", "Prompt"]);
    expect(placesOf(tree, ["Report", "Too salty."])).toEqual([-1, -1]);
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
});

test("the page names the agent that started this one, where the row of an ended one no longer does", async ($, on) => {
  const listed = (id: string, status: AgentInfo["status"], parentId?: string) =>
    listedAgent({
      id,
      status,
      model: "claude-haiku-5-5",
      description: `Task ${id}`,
      startTime: NOW - 60_000,
      ...(parentId === undefined ? {} : { parentId }),
    });
  mock.clock(on, { now: NOW });
  on("agent.list", () => ({
    value: [
      listed("cook", "running"),
      listed("soup", "completed", "cook"),
      listed("salt", "completed", "soup"),
      listed("fire", "running", "cook"),
    ],
  }));
  const ui = await $.ui.mount({ ...TERMINAL, ...paneOf(80, 30), surface: "terminal" });
  expect(drawnText(await ui.drawn())).not.toContain("by Task");
  const factsOf = async (id: string) => {
    await ui.press({ key: `agent:${id}` });
    const facts = await ui.find({ type: "Text", text: /^(Done|Working) · / });
    await ui.press({ key: "agents:back" });
    return facts?.text;
  };
  expect(await factsOf("soup")).toBe("Done · general-purpose · Haiku 5.5 · by Task cook");
  // These two stand under the agent that started them, which says it.
  expect(await factsOf("salt")).toBe("Done · general-purpose · Haiku 5.5");
  expect(await factsOf("fire")).toBe("Working · general-purpose · Haiku 5.5");
  await ui.unmount();
});

test("facts wider than the pane go on in a second row, so the name of the starting agent stays", async ($, on) => {
  await runAgents($, on, [
    { id: "long list of the things in the kitchen" },
    { id: "soup", status: "completed", text: "Fine.", parentId: "long list of the things in the kitchen" },
  ]);
  const ui = await $.ui.mount({ ...TERMINAL, ...paneOf(42, 30), surface: "terminal" });
  await ui.press({ key: "agent:soup" });
  const facts = await ui.find({ type: "Text", text: /^Done · / });
  // 40 columns: two stay free for the scroll bar.
  expect(facts?.text.split("\n")).toEqual([
    "Done · general-purpose · Haiku 5.5 · by",
    "Check the long list of the things in…",
  ]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("a session of 1.10.0 with an agent's page open comes up on the list, and the page opens again", async ($, on) => {
  keptFromBefore(on, { openAgent: { id: "soup", isPromptOpen: true, isReportOpen: true } });
  await runAgents($, on, [{ id: "soup", status: "completed", text: "Fine." }]);
  const ui = await $.ui.mount(TERMINAL);
  expect(blockLines(await ui.drawn(), "soup")).toHaveLength(1);
  await ui.press({ key: "agent:soup" });
  expectOrder(await ui.drawn(), ["Check the soup", "Report", "Fine.", "Calls", "▸ Prompt"]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});
