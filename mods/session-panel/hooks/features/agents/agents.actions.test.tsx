import type { AgentInfo, On, SiteView, UiViewResult } from "claude-code";
import { expect, mock, test } from "claude-code/testing";

import type { Drawn, DrawnElement } from "../../../tests/support";
import { SURFACES, drawnElements, drawnText, listedAgent, paneOf, showTab } from "../../../tests/support";

const NOW = 1_000_000;

const PANE = paneOf(60, 60);

const PEARS = listedAgent({
  id: "a1",
  description: "Sort the pears",
  label: "Counting the baskets",
  startTime: NOW - 65_000,
});

const APPLES = listedAgent({ id: "a2", description: "Sort the apples", startTime: NOW - 9000 });

const QUESTION = "Publish the mod on GitHub?";

/** The pane while Claude shows one agent, or the main conversation when it is empty. */
function paneWhile(viewed: string, surface: (typeof SURFACES)[number] = "terminal") {
  const view = viewed === "" ? {} : { agentId: viewed };
  return { ...PANE, surface, props: { ...PANE.props, view } };
}

function listAgents(on: On, agents: readonly AgentInfo[]) {
  mock.clock(on, { now: NOW });
  on("agent.list", () => ({ value: [...agents] }));
}

/** Answers each switch of Claude's view the same way, and keeps whom it was asked for. */
function answerView(on: On, answer: () => UiViewResult): string[] {
  const asked: string[] = [];
  on("ui.view", (_$, e: SiteView) => {
    asked.push(e.agentId ?? "main");
    return { value: answer() };
  });
  return asked;
}

/** The title of the page that is open, or "list". */
async function shownIn(ui: Drawn): Promise<string> {
  if ((await ui.find({ type: "Button", text: /‹ Back$/ })) === undefined) {
    return "list";
  }
  const title = await ui.find({ type: "Text", text: /^(● |○ )?(Sort the|Main conversation)/ });
  return title?.text.replace(/^\S /, "") ?? "";
}

function buttonOf(tree: unknown, key: string): DrawnElement | undefined {
  return drawnElements(tree).find((element) => element.type === "Button" && element.props?.key === key);
}

test("agents: a press on one shows it in Claude, and the pane keeps no open agent of its own", async ($, on) => {
  listAgents(on, [PEARS, APPLES]);
  const asked = answerView(on, () => ({}));
  for (const surface of SURFACES) {
    const ui = await $.ui.mount(paneWhile("", surface));
    await ui.press({ key: "agent:a1" });
    expect(asked.splice(0)).toEqual(["a1"]);
    expect(await shownIn(ui)).toBe("list");
    await ui.unmount();
  }
});

test("agents: the tab shows the page of the agent that Claude shows, whatever was open before", async ($, on) => {
  listAgents(on, [PEARS, APPLES]);
  answerView(on, () => ({ deny: "no agent under that id" }));
  for (const { before, title } of [
    { before: "a2", title: "Sort the apples" },
    { before: "main", title: "Main conversation" },
  ]) {
    const ui = await $.ui.mount(paneWhile(""));
    await ui.press({ key: `agent:${before}` });
    expect(await shownIn(ui)).toBe(title);
    await ui.unmount();
    for (const surface of SURFACES) {
      const viewing = await $.ui.mount(paneWhile("a1", surface));
      expect(await shownIn(viewing)).toBe("Sort the pears");
      await viewing.unmount();
    }
    const after = await $.ui.mount(paneWhile(""));
    await after.press({ key: "agents:back" });
    await after.unmount();
  }
});

test("agents: while Claude shows an agent the pane does not know, the tab shows the list, and its main row leads back", async ($, on) => {
  listAgents(on, [PEARS]);
  const asked = answerView(on, () => ({}));
  const ui = await $.ui.mount(paneWhile("unknown"));
  expect(await shownIn(ui)).toBe("list");
  await ui.press({ key: "agent:main" });
  expect(asked).toEqual(["main"]);
  await ui.unmount();
});

for (const { name, answer } of [
  { name: "refuses", answer: () => ({ deny: "no agent under that id" }) },
  {
    name: "fails",
    answer: () => {
      throw new Error("no view here");
    },
  },
]) {
  test(`agents: where Claude ${name}, a press opens the page in the pane`, async ($, on) => {
    listAgents(on, [PEARS]);
    const asked = answerView(on, answer);
    const ui = await $.ui.mount(paneWhile(""));
    await ui.press({ key: "agent:a1" });
    expect(asked).toEqual(["a1"]);
    expect(await shownIn(ui)).toBe("Sort the pears");
    await ui.unmount();
  });
}

test("agents: one that Claude does not list any more opens in the pane alone", async ($, on) => {
  const listed = [PEARS];
  mock.clock(on, { now: NOW });
  on("agent.list", () => ({ value: [...listed] }));
  on("agent.spawn", () => ({ model: "claude-opus-5-6", agentId: "a1" }));
  const asked = answerView(on, () => ({}));
  await $.agent.spawn({
    tool_use_id: "",
    provider: { plugin: "engine", tier: "core" },
    parentModel: "claude-opus-5-6",
    background: true,
    fork: false,
    prompt: "Sort them.",
    description: "Sort the pears",
    subagentType: "general-purpose",
  });
  listed.length = 0;
  const ui = await $.ui.mount(paneWhile(""));
  await ui.press({ key: "agent:a1" });
  expect(asked).toEqual([]);
  expect(await shownIn(ui)).toBe("Sort the pears");
  await ui.unmount();
});

test("agents: Back leaves the agent's page, and takes Claude back only from an agent", async ($, on) => {
  listAgents(on, [PEARS]);
  const answers: UiViewResult[] = [{ deny: "not now" }];
  const asked = answerView(on, () => answers.shift() ?? {});
  const ui = await $.ui.mount(paneWhile(""));
  await ui.press({ key: "agent:a1" });
  expect(await shownIn(ui)).toBe("Sort the pears");
  asked.length = 0;
  await ui.press({ key: "agents:back" });
  expect(asked).toEqual([]);
  expect(await shownIn(ui)).toBe("list");
  await ui.unmount();

  const viewing = await $.ui.mount(paneWhile("a1"));
  await viewing.press({ key: "agents:back" });
  expect(asked).toEqual(["main"]);
  await viewing.unmount();
});

test("agents: in the terminal the whole block of an agent is the button", async ($, on) => {
  listAgents(on, [PEARS]);
  const ui = await $.ui.mount(paneWhile(""));
  const block = drawnText(buttonOf(await ui.drawn(), "agent:a1"));
  expect(block).toMatch(/^● Sort the pears1m 5s .*general-purpose.*Counting the baskets$/);
  await ui.unmount();
});

test("agents: the main conversation opens the questions it waits for, and its page otherwise", async ($, on) => {
  mock.clock(on, { now: NOW });
  const ask = (questions: readonly { question: string }[]) =>
    $.tool.call({ tool: "mcp__session-panel__open_questions", questions } as never);
  await ask([{ question: QUESTION }]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount(paneWhile("", surface));
    await showTab(ui, "agents");
    await ui.press({ key: "agent:main" });
    expect(await ui.find({ type: "Text", text: /^Publish the mod/ })).toBeDefined();
    await ui.unmount();
  }
  await ask([]);
  const ui = await $.ui.mount(paneWhile(""));
  await showTab(ui, "agents");
  await ui.press({ key: "agent:main" });
  expect(await shownIn(ui)).toBe("Main conversation");
  await ui.unmount();
});

test("agents: the page offers the transcript only while Claude does not show it", async ($, on) => {
  listAgents(on, [PEARS]);
  const answers: UiViewResult[] = [{ deny: "not now" }];
  const asked = answerView(on, () => answers.shift() ?? {});
  const ui = await $.ui.mount(paneWhile(""));
  await ui.press({ key: "agent:a1" });
  await ui.press({ key: "agent:transcript" });
  expect(asked).toEqual(["a1", "a1"]);
  await ui.unmount();

  const viewing = await $.ui.mount(paneWhile("a1"));
  expect(await shownIn(viewing)).toBe("Sort the pears");
  expect(await viewing.find({ key: "agent:transcript" })).toBeUndefined();
  await viewing.unmount();
});
