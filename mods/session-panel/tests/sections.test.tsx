import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import type { Drawn, DrawnElement } from "./support";
import {
  SURFACES,
  answerInTurn,
  answerTools,
  drawnElements,
  drawnText,
  keptFromBefore,
  openCall,
  paneOf,
  showTab,
  spawnInput,
} from "./support";

const NOW = Date.parse("2026-12-24T10:00:00Z");

/** Two rows of tabs, a blank one and one that says no limits are known leave a page 22 rows. */
const ROOM = 22;

const PANE = { ...paneOf(44, ROOM + 4), surface: "terminal" } as const;

type Ui = Pick<Drawn, "press"> & {
  drawn: () => Promise<unknown>;
  find: (query: { key: string }) => Promise<{ text: string } | undefined>;
};

type Told = { id: string; description?: string; report?: string; prompt?: string; parentId?: string };

/** One agent for each, which ends with its report where it has one. */
async function runAgents($: Engine, on: On, told: readonly Told[], answers: Parameters<typeof answerTools>[1] = {}) {
  const clock = mock.clock(on, { now: NOW });
  answerTools(on, answers);
  on("agent.report", (_$, e) => ({ text: e.text }));
  const ids = told.map(({ id }) => id);
  on("agent.spawn", () => ({ model: "claude-haiku-5-5", agentId: ids.shift() ?? "spare" }));
  for (const { id, description, prompt, parentId } of told) {
    const parent = parentId === undefined ? {} : { parentAgentId: parentId };
    await $.agent.spawn(
      spawnInput({
        prompt: prompt ?? "Taste it.",
        description: description ?? `Taste the ${id}`,
        subagentType: "cook",
        ...parent,
      }),
    );
  }
  await clock.advance(5000);
  for (const { id, report } of told) {
    if (report !== undefined) {
      await $.agent.report({
        agentId: id,
        status: "completed",
        subagentType: "cook",
        provider: { plugin: "engine", tier: "core" },
        text: report,
      });
    }
  }
  return clock;
}

function command(agent: string, text: string) {
  return { tool: "Bash", command: text, agentId: agent } as const;
}

function lines(count: number, word: string): string {
  return Array.from({ length: count }, (_, index) => `${word} ${index + 1}.`).join("\n");
}

/** The boxes of the frame: the pane, and in it the tabs, the view and what stands under it. */
function frameOf(tree: unknown): { pane: DrawnElement | undefined; parts: DrawnElement[] } {
  const pane = drawnElements(tree).find(({ props }) => props?.overflow === "hidden");
  return { pane, parts: (pane?.children ?? []) as DrawnElement[] };
}

/** What an element reads, the label of a button included. */
function textOf(element: DrawnElement | string): string {
  if (typeof element === "string") {
    return element;
  }
  const label = element.props?.label;
  const children = (element.children ?? []).filter((child) => child !== null) as (DrawnElement | string)[];
  return typeof label === "string" ? label : children.map(textOf).join("");
}

/** The rows of the view, as the counting has them: a blank one for a gap, and a box of a fixed height as high as it is. */
function rowsOf(element: DrawnElement): string[] {
  const children = (element.children ?? []).filter((child) => child !== null) as (DrawnElement | string)[];
  const { height, flexDirection, gap, paddingTop } = element.props ?? {};
  const [content] = children;
  if (element.type === "Button" && typeof content === "object" && content.type === "Box") {
    return rowsOf(content);
  }
  if (element.type !== "Box" || flexDirection === "row") {
    return textOf(element).split("\n");
  }
  const parts = children.map((child) => (typeof child === "string" ? [child] : rowsOf(child)));
  const rows = parts.flatMap((part, index) => (gap === "md" && index > 0 ? ["", ...part] : part));
  const padded = paddingTop === "md" ? ["", ...rows] : rows;
  return typeof height === "number" ? Array.from({ length: height }, (_, index) => padded[index] ?? "") : padded;
}

/** What each row of the view reads, from the top. */
async function viewRows(ui: Ui): Promise<string[]> {
  const view = frameOf(await ui.drawn()).parts[1] ?? {};
  return rowsOf({ ...view, props: { ...view.props, height: undefined } }).map((row) => row.trim());
}

async function headings(ui: Ui): Promise<string[]> {
  return (await viewRows(ui)).filter((row) => /^[▸▾] |^(Report|Calls|Context|Agents|Prompt|Writes)\b/.test(row));
}

async function turnTo(ui: Ui, key: "page:older" | "page:newer"): Promise<string[]> {
  await ui.press({ key });
  return viewRows(ui);
}

test("an agent's page that fits has its report and its calls open, with headings that are no buttons", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: lines(3, "Finding") }]);
  for (const text of ["ls", "sleep 100"]) {
    await $.tool.call(command("soup", text));
  }
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  const rows = await viewRows(ui);
  expect(rows.slice(0, 2)).toEqual(["‹ Back", "✓ Taste the soup"]);
  expect(rows.slice(4)).toEqual([
    "",
    "Report",
    "Finding 1.",
    "Finding 2.",
    "Finding 3.",
    "",
    "Calls  2",
    expect.stringContaining("sleep 100"),
    expect.stringContaining("ls"),
    "",
    "▸ Prompt",
  ]);
  expect([await ui.find({ key: "report:open" }), await ui.find({ key: "agent:recent" })]).toEqual([
    undefined,
    undefined,
  ]);
  expect(await ui.find({ key: "page:older" })).toBeUndefined();
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("a report of 40 rows is open by page, the calls are a heading, and a press on them changes the two", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: lines(40, "Finding") }]);
  await $.tool.call(command("soup", "ls"));
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  const first = await viewRows(ui);
  expect(first).toHaveLength(ROOM);
  // Four rows of head, a blank one, the open heading, 12 findings, a blank one, two headings and the row that turns.
  expect(first.slice(4, 7)).toEqual(["", "▾ Report", "Finding 1."]);
  expect(first.slice(-5)).toEqual(["Finding 12.", "", "▸ Calls  1", "▸ Prompt", "28 more ›"]);

  const second = await turnTo(ui, "page:older");
  expect(second.slice(0, 7)).toEqual([...first.slice(0, 6), "Finding 13."]);
  expect(second.slice(-5)).toEqual(["Finding 24.", "", "▸ Calls  1", "▸ Prompt", "‹ previous16 more ›"]);
  await ui.press({ key: "page:older" });
  const last = await turnTo(ui, "page:older");
  expect(last.filter((row) => row.startsWith("Finding"))).toEqual([37, 38, 39, 40].map((n) => `Finding ${n}.`));
  expect(last.at(-1)).toBe("‹ previous");
  expect(last).toHaveLength(ROOM);

  await ui.press({ key: "agent:recent" });
  expect(await headings(ui)).toEqual(["▸ Report", "▾ Calls  1", "▸ Prompt"]);
  expect((await viewRows(ui)).join("\n")).not.toContain("Finding");
  expect(await ui.find({ key: "page:older" })).toBeUndefined();
  // The report opens on its first page again, and so does the page.
  await ui.press({ key: "report:open" });
  expect(await viewRows(ui)).toEqual(first);
  await ui.press({ key: "page:older" });
  await ui.press({ key: "agents:back" });
  await ui.press({ key: "agent:soup" });
  expect(await viewRows(ui)).toEqual(first);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("a second press on the prompt folds it, and the first section is open again", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: "Fine.", prompt: lines(40, "Step") }]);
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  expect(await headings(ui)).toEqual(["Report", "Calls  0", "▸ Prompt"]);
  await ui.press({ key: "prompt:open" });
  expect(await headings(ui)).toEqual(["▸ Report", "▸ Calls  0", "▾ Prompt"]);
  const rows = await viewRows(ui);
  expect([rows.length, rows.at(-1)]).toEqual([ROOM, "27 more ›"]);
  await ui.press({ key: "prompt:open" });
  expect(await headings(ui)).toEqual(["Report", "Calls  0", "▸ Prompt"]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("an agent at work opens on its calls, a failed one with its error counts for its rows", async ($, on) => {
  const calls = Array.from({ length: 8 }, (_, index) => `stir ${index + 1}`);
  const failure = { text: "The pot is not there. ".repeat(6), isError: true };
  const answers = Object.fromEntries(calls.map((call) => [call, failure]));
  const told = [
    { id: "soup", prompt: lines(3, "Step") },
    { id: "salt", parentId: "soup" },
  ];
  await runAgents($, on, told, answers);
  for (const call of calls) {
    await $.tool.call(command("soup", call));
  }
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  expect(await headings(ui)).toEqual(["▾ Calls  8", "▸ Agents  1 agent", "▸ Prompt"]);
  const rows = await viewRows(ui);
  expect(rows).toHaveLength(ROOM);
  // Three rows for each: the call, and two of its error.
  expect(rows.filter((row) => row.includes("stir"))).toHaveLength(4);
  expect(rows.at(-1)).toBe("4 older ›");
  await ui.press({ key: "agent:children" });
  expect(await headings(ui)).toEqual(["▸ Calls  8", "▾ Agents  1 agent", "▸ Prompt"]);
  expect(await ui.find({ key: "agent:salt" })).toBeDefined();
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("what is open on one agent's page counts for no other one", async ($, on) => {
  await runAgents($, on, [
    { id: "soup", report: lines(40, "Finding") },
    { id: "bread", report: lines(40, "Crumb") },
  ]);
  const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, view: { agentId: "soup" } } });
  await ui.press({ key: "page:older" });
  expect((await viewRows(ui))[6]).toBe("Finding 13.");
  // Claude goes to the other agent by itself.
  await ui.redraw({ ...PANE.props, view: { agentId: "bread" } });
  expect((await viewRows(ui))[6]).toBe("Crumb 1.");
  await ui.redraw({ ...PANE.props, view: { agentId: "soup" } });
  expect((await viewRows(ui))[6]).toBe("Finding 13.");
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("the main conversation's page has its context first and no list of agents", async ($, on) => {
  await runAgents($, on, [{ id: "soup" }]);
  await $.tool.call({ tool: "Bash", command: "ls" });
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "agents");
    await ui.press({ key: "agent:main" });
    const drawn = drawnText(await ui.drawn());
    expect(drawn).toContain("1 call · 1 agent");
    expect(drawn).not.toContain("Taste the soup");
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
});

test("a room too low for a page gives up its facts first, then the name, and never the way back", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: lines(40, "Finding") }]);
  const seen: Record<number, string[]> = {};
  for (const room of [14, 10, 7, 6, 3]) {
    const ui = await $.ui.mount({ ...PANE, ...paneOf(44, room + 4), surface: "terminal" });
    await ui.press({ key: "agent:soup" });
    seen[room] = await viewRows(ui);
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  }
  expect(seen[14]).toHaveLength(14);
  expect(seen[14]?.slice(4)).toEqual([
    "",
    "▾ Report",
    ...["Finding 1.", "Finding 2.", "Finding 3.", "Finding 4.", "Finding 5."],
    ...["▸ Calls  0", "▸ Prompt", "35 more ›"],
  ]);
  expect(seen[10]).toEqual([
    ...["‹ Back", "✓ Taste the soup", "", "▾ Report", "Finding 1.", "Finding 2.", "Finding 3."],
    ...["▸ Calls  0", "▸ Prompt", "37 more ›"],
  ]);
  expect(seen[7]).toEqual([
    ...["‹ Back", "▾ Report", "Finding 1.", "Finding 2.", "▸ Calls  0", "▸ Prompt", "38 more ›"],
  ]);
  // Six rows are its least: below that what stands under it gives way.
  expect(seen[6]).toEqual(["‹ Back", "▾ Report", "Finding 1.", "▸ Calls  0", "▸ Prompt", "39 more ›"]);
  expect(seen[3]).toEqual(seen[6]);
});

test("a call with 120 raw lines reaches the last one by page, and its writes are one press away", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  const answer = (count: number) => JSON.stringify(Array.from({ length: count }, (_, index) => index + 1));
  answerInTurn(on, { "curl https://a.example/x": [answer(117), answer(118)] });
  for (const text of ["curl https://a.example/x", "curl -X POST https://a.example/x", "curl https://a.example/x"]) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: text });
  }
  const ui = await $.ui.mount(PANE);
  await openCall(ui, "GET a.example/x");
  // One change and one write fit, and what changed needs no heading.
  expect((await viewRows(ui)).slice(5)).toEqual([
    "",
    "[117] added",
    "+  118",
    "",
    "Writes between the two",
    expect.stringContaining("POST /x"),
  ]);
  await ui.press({ key: "call:raw" });
  const first = await viewRows(ui);
  expect(first).toHaveLength(ROOM);
  expect(first.slice(5, 9)).toEqual(["", "▾ Last answer", "[", "1,"]);
  expect(first.slice(-3)).toEqual(["", "▸ Writes between the two", "108 more ›"]);
  let rows = first;
  const seen = [...first];
  while ((await ui.find({ key: "page:older" })) !== undefined) {
    rows = await turnTo(ui, "page:older");
    seen.push(...rows);
    expect(rows).toHaveLength(ROOM);
  }
  for (let line = 1; line <= 118; line += 1) {
    expect(seen).toContain(line === 118 ? "118" : `${line},`);
  }
  expect(rows.filter((row) => row === "]")).toHaveLength(1);

  await ui.press({ key: "call:writes" });
  expect((await viewRows(ui)).slice(6)).toEqual([
    "▸ Last answer",
    "▾ Writes between the two",
    expect.stringContaining("POST /x"),
  ]);
  // Fields and Raw both start from the top of what they show.
  await ui.press({ key: "call:raw" });
  await ui.press({ key: "call:raw" });
  expect(await viewRows(ui)).toEqual(first);
  await ui.press({ key: "call:back" });
  await ui.unmount();
});

test("a call with one long answer turns it with no heading over it, and another call starts on its first page", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  answerInTurn(on, {
    "curl https://a.example/x": [lines(60, "Line").replaceAll("\n", "\r\n\tthen\r\n")],
    "curl https://a.example/y": [lines(60, "Row")],
  });
  for (const path of ["x", "y"]) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: `curl https://a.example/${path}` });
  }
  const ui = await $.ui.mount(PANE);
  await openCall(ui, "GET a.example/x");
  const rows = await viewRows(ui);
  expect(rows).toHaveLength(ROOM);
  expect(rows.slice(4, 8)).toEqual(["", "Line 1.", "then", "Line 2."]);
  expect(JSON.stringify(await ui.drawn())).not.toMatch(/\\[rt]/);
  await ui.press({ key: "page:older" });
  await ui.press({ key: "call:back" });
  await openCall(ui, "GET a.example/y");
  expect((await viewRows(ui))[5]).toBe("Row 1.");
  await ui.press({ key: "call:back" });
  await ui.unmount();
});

test("the frame has the pane's rows on every tab, and none of its three parts shrinks", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: lines(40, "Finding") }]);
  for (const [bodyRows, room] of [
    [40, 36],
    [ROOM + 4, ROOM],
    [16, 12],
    [8, 4],
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, ...paneOf(44, bodyRows), surface: "terminal" });
    for (const tab of ["agents", "files", "network", "questions"]) {
      await showTab(ui, tab);
      const tree = await ui.drawn();
      const { pane, parts } = frameOf(tree);
      expect(pane?.props).toMatchObject({ height: bodyRows, overflow: "hidden" });
      expect(parts.map(({ props }) => props?.flexShrink)).toEqual([0, 0, 0]);
      expect(parts[1]?.props).toMatchObject({ minHeight: room });
      expect(drawnElements(tree).filter(({ props }) => props?.overflowY !== undefined)).toEqual([]);
    }
    await ui.unmount();
  }
});

test("a row has all the columns of the pane, and a text goes as far as its right edge", async ($, on) => {
  const report = "word ".repeat(30).trim();
  await runAgents($, on, [{ id: "soup", report }]);
  const ui = await $.ui.mount(PANE);
  const boxes = drawnElements(await ui.drawn()).filter(({ type }) => type === "Box");
  expect(boxes.filter(({ props }) => props?.paddingRight !== undefined)).toEqual([]);
  // The button around it keeps one column.
  const card = drawnElements(await ui.drawn()).find(({ props }) => props?.key === "agent:soup");
  expect((card?.children?.[0] as DrawnElement | undefined)?.props?.width).toBe(43);
  await ui.press({ key: "agent:soup" });
  // 42 columns beside the indent hold eight words of five.
  const rows = (await viewRows(ui)).filter((row) => row.startsWith("word"));
  expect(rows.map((row) => row.split(" ").length)).toEqual([8, 8, 8, 6]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("other surfaces draw every section open and no page", async ($, on) => {
  await runAgents($, on, [{ id: "soup", report: lines(40, "Finding"), prompt: lines(5, "Step") }]);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await showTab(ui, "agents");
  await ui.press({ key: "agent:soup" });
  const drawn = drawnText(await ui.drawn());
  for (const text of ["Report", "Finding 1.", "Calls", "No calls yet.", "Prompt", "Step 5."]) {
    expect(drawn).toContain(text);
  }
  expect(drawn).not.toMatch(/[▸▾]| more ›/);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("a session of 1.14.0 with a page and its prompt open comes up well", async ($, on) => {
  keptFromBefore(on, {
    openAgent: {
      shape: "open-agent-2",
      value: { id: "soup", isPromptOpen: true, isPromptWhole: true, isReportWhole: true },
    },
    network: { shape: "network-2", value: { view: "activity", endpoint: "GET a.example/x", isRaw: false } },
    pane: { shape: "pane-7", value: { tab: "agents", folded: ["agent:recent", "fill:parts"], page: 0 } },
  });
  await runAgents($, on, [{ id: "soup", report: lines(40, "Finding") }], {
    "curl https://a.example/x": { text: lines(60, "Line") },
  });
  await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  const ui = await $.ui.mount(PANE);
  expect(await ui.find({ key: "agent:soup" })).toBeDefined();
  await ui.press({ key: "agent:soup" });
  expect(await headings(ui)).toEqual(["▾ Report", "▸ Calls  0", "▸ Prompt"]);
  await ui.press({ key: "agents:back" });
  // The page of a call stays open, and its value has no section yet.
  await showTab(ui, "network");
  expect((await viewRows(ui)).slice(0, 2)).toEqual(["‹ Back", "GET /x"]);

  expect((await turnTo(ui, "page:older")).at(-1)).toMatch(/^‹ previous/);
  await ui.press({ key: "call:back" });
  await ui.unmount();
});

const LONG_TITLE = "Taste the soup, the salt, the bread and all of the pears";

// The head, the calls and the closed prompt take 11 rows with their blank ones, and the report its two and its text.
for (const [name, fitting, more] of [
  ["a short name", 11, {}],
  ["a name of two rows", 10, { description: LONG_TITLE }],
  ["an agent at work under it, of two rows", 7, { child: "salt" }],
] as const) {
  test(`with ${name} a report of ${fitting} rows is the longest that leaves every section open`, async ($, on) => {
    const child =
      "child" in more
        ? [
            { id: "salt", parentId: "short" },
            { id: "salz", parentId: "long" },
          ]
        : [];
    const description = "description" in more ? more.description : "Taste it";
    const told = [
      { id: "short", description, report: lines(fitting, "Finding") },
      { id: "long", description, report: lines(fitting + 1, "Finding") },
    ];
    await runAgents($, on, [...told, ...child]);
    const ui = await $.ui.mount(PANE);
    await ui.press({ key: "agent:short" });
    expect((await headings(ui))[0]).toBe("Report");
    expect(await viewRows(ui)).toHaveLength(ROOM);
    await ui.press({ key: "agents:back" });
    await ui.press({ key: "agent:long" });
    expect((await headings(ui))[0]).toBe("▾ Report");
    expect((await viewRows(ui)).length).toBeLessThanOrEqual(ROOM);
    await ui.press({ key: "agents:back" });
    await ui.unmount();
  });
}

test("an answer alone on its page fits up to the last row, and has no heading when it turns", async ($, on) => {
  mock.clock(on, { now: NOW });
  answerInTurn(on, {
    "curl https://a.example/x": [lines(17, "Line")],
    "curl https://a.example/y": [lines(18, "Line")],
  });
  for (const path of ["x", "y"]) {
    await $.tool.call({ tool: "Bash", command: `curl https://a.example/${path}` });
  }
  const ui = await $.ui.mount(PANE);
  await openCall(ui, "GET a.example/x");
  expect((await viewRows(ui)).slice(4)).toEqual(["", ...lines(17, "Line").split("\n")]);
  await ui.press({ key: "call:back" });
  await openCall(ui, "GET a.example/y");
  expect((await viewRows(ui)).slice(4)).toEqual(["", ...lines(16, "Line").split("\n"), "2 more ›"]);
  await ui.press({ key: "call:back" });
  await ui.unmount();

  const other = await $.ui.mount({ ...PANE, surface: "vscode" });
  await openCall(other, "GET a.example/y");
  expect(drawnText(await other.drawn())).toContain("Line 18.");
  expect(drawnText(await other.drawn())).not.toContain("Answer");
  await other.press({ key: "call:back" });
  await other.unmount();
});

test("a text on a page keeps its blank rows, has no tabs, and fills the pane to its last column", async ($, on) => {
  const wide = `${"x".repeat(20)} ${"y".repeat(21)}`;
  await runAgents($, on, [{ id: "soup", report: `${wide}\n\n\t- two` }]);
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  const texts = drawnElements(await ui.drawn())
    .filter(({ type }) => type === "Text")
    .map(drawnText);
  const first = texts.indexOf(wide);
  expect(texts.slice(first, first + 3)).toEqual([wide, " ", "  - two"]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("the calls a person turned stay open when their agent ends with a report", async ($, on) => {
  const calls = Array.from({ length: 8 }, (_, index) => `stir ${index + 1}`);
  const failure = { text: "The pot is not there. ".repeat(6), isError: true };
  const answers = Object.fromEntries(calls.map((call) => [call, failure]));
  await runAgents($, on, [{ id: "soup" }], answers);
  for (const call of calls) {
    await $.tool.call(command("soup", call));
  }
  const ui = await $.ui.mount(PANE);
  await ui.press({ key: "agent:soup" });
  const turned = await turnTo(ui, "page:older");
  await $.agent.report({
    agentId: "soup",
    status: "completed",
    subagentType: "cook",
    provider: { plugin: "engine", tier: "core" },
    text: lines(40, "Finding"),
  });
  expect(await headings(ui)).toEqual(["▸ Report", "▾ Calls  8", "▸ Prompt"]);
  expect((await viewRows(ui)).at(-1)).toBe(turned.at(-1));
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("facts wider than a narrow pane are counted as the two rows they take", async ($, on) => {
  await runAgents($, on, [{ id: "soup" }], { ls: { text: "No.", isError: true } });
  await $.tool.call(command("soup", "ls"));
  const ui = await $.ui.mount({ ...PANE, ...paneOf(20, ROOM + 4), surface: "terminal" });
  await ui.press({ key: "agent:soup" });
  const rows = await viewRows(ui);
  expect(rows.slice(4, 6)).toEqual([expect.stringMatching(/^5s · 1 failed of 1$/), "call"]);
  await ui.press({ key: "agents:back" });
  await ui.unmount();
});

test("a call's changes turn by whole fields, and each one takes its three rows", async ($, on) => {
  const clock = mock.clock(on, { now: NOW });
  const answer = (from: number) =>
    JSON.stringify(Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`pot${index}`, from + index])));
  answerInTurn(on, { "curl https://a.example/x": [answer(0), answer(100)] });
  for (let count = 0; count < 2; count += 1) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: "curl https://a.example/x" });
  }
  const ui = await $.ui.mount(PANE);
  await openCall(ui, "GET a.example/x");
  const rows = await viewRows(ui);
  // Five rows of head, a blank one, 15 for five fields, and the row that turns.
  expect(rows.slice(5, 9)).toEqual(["", "pot0", "-  0", "+  100"]);
  expect(rows.slice(-4)).toEqual(["pot4", "-  4", "+  104", "5 more ›"]);
  expect(rows).toHaveLength(ROOM);
  await ui.press({ key: "call:back" });
  await ui.unmount();
});
