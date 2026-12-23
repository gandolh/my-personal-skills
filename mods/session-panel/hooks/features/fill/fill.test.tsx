import type { On } from "claude-code";
import type { Engine } from "claude-code/testing";
import { expect, mock, test } from "claude-code/testing";

import type { DrawnElement } from "../../../tests/support";
import { SURFACES, answerTools, drawnElements, drawnText, eachSurface, paneOf, showTab } from "../../../tests/support";

const PANE = paneOf(90, 60);

const START = 1_000_000;

/** What the engine would answer. `percent` is of the model's window, as the engine gives it. */
type Context = {
  tokens?: number;
  percent?: number;
  isWarm?: boolean;
  compactsAt?: number;
  weekPercent?: number;
  slowCalls: number;
  /** What happens in the session while the slow call runs. */
  meanwhile?: () => Promise<unknown>;
};

function useContext(on: On, fields: Partial<Context> = {}): Context {
  const context: Context = { compactsAt: 367_000, slowCalls: 0, ...fields };
  on("session.usage", async (_$, e) => {
    if (e.breakdown === undefined) {
      return { value: usageOf(context) as never };
    }
    context.slowCalls += 1;
    await context.meanwhile?.();
    return { value: usageOf(context, breakdownOf(context)) as never };
  });
  on("session.measure", (_$, e) => ({ changed: e.changed }));
  return context;
}

function usageOf(context: Context, breakdown?: object) {
  const { tokens, percent, isWarm = true, weekPercent } = context;
  const week = { kind: "seven_day", percentUsed: weekPercent, resetsAt: new Date(START + 90_000_000).toISOString() };
  return {
    startedAt: 0,
    context: { window: 1_000_000, tokens, percent, breakdown },
    rateLimits: weekPercent === undefined ? [] : [week],
    promptCache: { isWarm, ttl: "1h" },
  };
}

function breakdownOf({ compactsAt }: Context) {
  return {
    categories: [
      { id: "system_prompt", name: "System prompt", kind: "used", tokens: 11_000 },
      { id: "system_tools", name: "System tools", kind: "used", tokens: 20_000 },
      { id: "mcp_tools_deferred", name: "MCP tools", kind: "deferred", tokens: 90_000 },
      { id: "messages", name: "Messages", kind: "used", tokens: 197_000 },
      { id: "autocompact_buffer", name: "Autocompact buffer", kind: "buffer", tokens: 33_000 },
      { id: "free_space", name: "Free space", kind: "free", tokens: 139_000 },
    ],
    totalTokens: 228_000,
    maxTokens: 400_000,
    rawMaxTokens: 400_000,
    autoCompactThreshold: compactsAt,
    isAutoCompactEnabled: compactsAt !== undefined,
  };
}

/** The end of a turn, as the engine reports it. */
function measure($: Engine, context: Context, tokens?: number): Promise<unknown> {
  context.tokens = tokens;
  return $.session.measure({
    context: { window: 1_000_000, tokens, percent: context.percent },
    rateLimits: [],
    changed: ["context"],
  });
}

/** Runs one command whose result has a size in tokens, and lets a second pass. */
async function runCommand($: Engine, clock: { advance: (ms: number) => Promise<unknown> }, command: string) {
  await $.tool.call({ tool: "Bash", command });
  await clock.advance(1000);
}

function textOfTokens(tokens: number): string {
  return "x".repeat(tokens * 2.4);
}

function meterRow(tree: unknown): string {
  return /Context\d+%(?:\d+k|cold)/.exec(drawnText(tree))?.[0] ?? "";
}

function rowNamed(tree: unknown, label: string): DrawnElement[] {
  const rows = drawnElements(tree).filter(
    (element) => element.type === "Box" && element.props?.flexDirection === "row",
  );
  return drawnElements(rows.findLast((row) => drawnText(row).startsWith(label)));
}

/** The part of the main conversation's page that has the largest results. */
function largestResults(tree: unknown): string {
  const section = /Largest results(.*?)Calls/.exec(drawnText(tree))?.[1] ?? "";
  return section.replace("▾", "").trim();
}

eachSurface("the row shows the share of where it compacts and the room left", async ($, on, surface) => {
  mock.clock(on, { now: START });
  const context = useContext(on, { percent: 23 });
  await measure($, context, 228_000);
  const ui = await $.ui.mount({ ...PANE, surface });
  for (const tab of ["agents", "network"]) {
    await showTab(ui, tab);
    expect(meterRow(await ui.drawn())).toBe("Context62%139k");
  }
  await ui.unmount();
});

test("with automatic compaction off, the share is of the window", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on, { compactsAt: undefined });
  await measure($, context, 228_000);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(meterRow(await ui.drawn())).toBe("Context57%172k");
  await ui.unmount();
});

test("before the first answer there is no row, no section and no slow call", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on);
  await measure($, context);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: "agent:main" });
  expect(drawnText(await ui.drawn())).not.toContain("Context");
  expect(context.slowCalls).toBe(0);
  await ui.unmount();
});

test("a cold cache reads cold on a muted bar", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on);
  await measure($, context, 228_000);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(barTone(await ui.drawn(), "Context")).toBe("suggestion");
  context.isWarm = false;
  await showTab(ui, "files");
  const tree = await ui.drawn();
  expect(meterRow(tree)).toBe("Context62%cold");
  expect(barTone(tree, "Context")).toBe("subtle");
  await ui.unmount();
});

test("the share takes the quota's colours, by a name the surface knows", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on, { weekPercent: 78 });
  for (const [surface, high] of [
    ["vscode", "yellow"],
    ["terminal", "warning"],
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await measure($, context, 301_000);
    let tree = await ui.drawn();
    expect(textTone(tree, "Context", "82%")).toBe(high);
    expect(barTone(tree, "Context")).toBe(high);
    expect(textTone(tree, "Week", "78%")).toBe(high);
    await measure($, context, 331_000);
    tree = await ui.drawn();
    expect(textTone(tree, "Context", "90%")).toBe("error");
    await ui.unmount();
  }
});

test("in the terminal the row opens the main conversation's page; elsewhere it has no button", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on);
  await measure($, context, 228_000);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    const buttons = rowNamed(await ui.drawn(), "Context").filter((element) => element.type === "Button");
    if (surface === "terminal") {
      await ui.press({ key: "fill:open" });
      expect(await ui.find({ type: "Text", text: /^Main conversation/ })).toBeDefined();
    } else {
      expect(buttons).toEqual([]);
    }
    await ui.unmount();
  }
});

eachSurface("the page shows what fills the context, and the five largest results", async ($, on, surface) => {
  const clock = mock.clock(on, { now: START });
  const context = useContext(on);
  const sizes = { one: 1000, seven: 7000, three: 3000, six: 6000, two: 2000, five: 5000, four: 4000 };
  answerTools(
    on,
    Object.fromEntries(
      Object.entries(sizes).map(([name, tokens]) => [name, { text: textOfTokens(tokens), isError: name === "six" }]),
    ),
  );
  for (const command of Object.keys(sizes)) {
    await runCommand($, clock, command);
  }
  await measure($, context, 228_000);
  await clock.advance(60_000);

  const ui = await $.ui.mount({ ...PANE, surface });
  await ui.press({ key: "agent:main" });
  const drawn = drawnText(await ui.drawn());
  expect(drawn).toMatch(/Context\s*228k of 367kBefore/);
  expect(drawn).toMatch(/Before the first message31kResults28kThe rest of the talk169k/);
  expect(largestResults(await ui.drawn())).toBe(
    ["✓seven7k · 1m ago", "✗six6k · 1m ago", "✓five5k · 1m ago", "✓four4k · 1m ago", "✓three3k · 1m ago"].join(""),
  );
  await ui.unmount();
});

test("a result counts at the size Claude got, not at what the command printed", async ($, on) => {
  const clock = mock.clock(on, { now: START });
  const context = useContext(on);
  on("tool.call", () => ({ result: textOfTokens(16_000), text: textOfTokens(1000) }));
  await runCommand($, clock, "npm test");
  await measure($, context, 40_000);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: "agent:main" });
  expect(largestResults(await ui.drawn())).toContain("npm test1k");
  await ui.unmount();
});

test("a compaction in the middle of a turn takes the results of before it off the list", async ($, on) => {
  const clock = mock.clock(on, { now: START });
  const context = useContext(on);
  answerTools(on);
  await measure($, context, 350_000);
  await runCommand($, clock, "npm run build");
  context.tokens = 330_000;
  await runCommand($, clock, "npm test");

  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  await ui.press({ key: "agent:main" });
  expect(meterRow(await ui.drawn())).toBe("Context90%37k");
  expect(largestResults(await ui.drawn())).toMatch(/npm run build.*npm test|npm test.*npm run build/);

  context.tokens = 40_000;
  await runCommand($, clock, "git status");
  await runCommand($, clock, "git diff");
  await measure($, context, 41_000);
  expect(meterRow(await ui.drawn())).toBe("Context11%326k");
  const largest = largestResults(await ui.drawn());
  expect(largest).toContain("git status");
  expect(largest).toContain("git diff");
  expect(largest).not.toContain("npm");
  await ui.unmount();
});

test("an agent's call is no reading of the main conversation", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on);
  answerTools(on);
  await measure($, context, 100_000);
  context.tokens = 120_000;
  await $.tool.call({ tool: "Bash", command: "npm test", agentId: "a1" });
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(meterRow(await ui.drawn())).toBe("Context27%267k");
  await ui.unmount();
});

test("the slow call runs at the first measure, after a compaction, and once in ten minutes", async ($, on) => {
  const clock = mock.clock(on, { now: START });
  const context = useContext(on);
  answerTools(on);
  await measure($, context, 100_000);
  expect(context.slowCalls).toBe(1);
  for (const tokens of [110_000, 120_000, 130_000]) {
    await clock.advance(60_000);
    await runCommand($, clock, "npm test");
    await measure($, context, tokens);
  }
  expect(context.slowCalls).toBe(1);
  await measure($, context, 30_000);
  expect(context.slowCalls).toBe(2);
  await clock.advance(600_001);
  await measure($, context, 31_000);
  expect(context.slowCalls).toBe(3);
});

test("in a long first turn the row comes with the first tool call, for one slow call", async ($, on) => {
  mock.clock(on, { now: START });
  const context = useContext(on, { tokens: 228_000 });
  answerTools(on);
  await Promise.all(["npm test", "git status", "git diff"].map((command) => $.tool.call({ tool: "Bash", command })));
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(meterRow(await ui.drawn())).toBe("Context62%139k");
  expect(context.slowCalls).toBe(1);
  await ui.unmount();
});

test("a cleared conversation starts with no row and no results", async ($, on) => {
  const clock = mock.clock(on, { now: START });
  const context = useContext(on);
  answerTools(on);
  on("session.end", () => ({ sessionId: "s1" }));
  await measure($, context, 228_000);
  await runCommand($, clock, "npm test");
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(meterRow(await ui.drawn())).toBe("Context62%139k");
  await $.session.end({ reason: "clear", sessionId: "s1", resume: { id: "s1" } });
  await ui.press({ key: "agent:main" });
  expect(drawnText(await ui.drawn())).not.toMatch(/Context|Largest/);
  await measure($, context, 20_000);
  expect(meterRow(await ui.drawn())).toBe("Context5%347k");
  expect(largestResults(await ui.drawn())).toBe("");
  await ui.unmount();
});

test("a conversation cleared while the slow call runs has no row", async ($, on) => {
  mock.clock(on, { now: START });
  on("session.end", () => ({ sessionId: "s1" }));
  const context = useContext(on, {
    meanwhile: () => $.session.end({ reason: "clear", sessionId: "s1", resume: { id: "s1" } }),
  });
  await measure($, context, 228_000);
  expect(context.slowCalls).toBe(1);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(drawnText(await ui.drawn())).not.toContain("Context");
  await ui.unmount();
});

function barTone(tree: unknown, label: string): unknown {
  return rowNamed(tree, label)
    .filter((element) => element.type === "Box" && String(element.props?.width).endsWith("%"))
    .map((element) => element.props?.backgroundColor)[0];
}

function textTone(tree: unknown, label: string, text: string): unknown {
  return rowNamed(tree, label).find((element) => element.type === "Text" && drawnText(element).trim() === text)?.props
    ?.color;
}
