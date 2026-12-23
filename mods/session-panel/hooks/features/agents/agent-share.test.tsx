import type { AgentInfo, On } from "claude-code";
import type { Engine } from "claude-code/testing";
import { expect, mock, test } from "claude-code/testing";

import type { DrawnElement } from "../../../tests/support";
import { drawnElements, drawnText, eachSurface, listedAgent, paneOf } from "../../../tests/support";

const PANE = paneOf(90, 60);

const NOW = 1_000_000;

/** A session that compacts at 367,000 of a window of 400,000, and lists these agents. */
function session(on: On, agents: readonly AgentInfo[]) {
  on("agent.list", () => ({ value: [...agents] }));
  const context = { window: 1_000_000, tokens: 100_000 };
  const breakdown = { categories: [], rawMaxTokens: 400_000, autoCompactThreshold: 367_000 };
  on("session.usage", (_$, e) => ({
    value: {
      startedAt: 0,
      context: e.breakdown === undefined ? context : { ...context, breakdown },
      rateLimits: [],
      promptCache: { isWarm: true, ttl: "1h" },
    } as never,
  }));
  on("session.measure", (_$, e) => ({ changed: e.changed }));
}

/** The session's first answer, which tells the pane where it compacts. */
function answered($: Engine) {
  return $.session.measure({
    context: { window: 1_000_000, tokens: 100_000 },
    rateLimits: [],
    changed: ["context"],
  });
}

function working(id: string, tokenCount: number, fields: Partial<AgentInfo> = {}): AgentInfo {
  return listedAgent({
    id,
    description: `Task ${id}`,
    model: "claude-opus-5-5",
    contextWindowSize: 1_000_000,
    startTime: NOW,
    tokenCount,
    tokenSamples: [tokenCount],
    ...fields,
  });
}

/** The text element that reads exactly this. */
function textOf(tree: unknown, text: string): DrawnElement | undefined {
  return drawnElements(tree).find((element) => element.type === "Text" && drawnText(element) === text);
}

eachSurface("a working agent's row ends in its share, in the warning colour from 75%", async ($, on, surface) => {
  mock.clock(on, { now: NOW });
  session(on, [working("a1", 300_000)]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface });
  const tree = await ui.drawn();
  expect(drawnText(tree)).toContain("general-purpose · Opus 5.5 · context 82%");
  const share = textOf(tree, "context 82%");
  expect(share?.props?.color).toBe(surface === "terminal" ? "warning" : "yellow");
  expect(share?.props?.dimColor ?? false).toBe(false);
  const indent = surface === "terminal" ? "  " : "";
  expect(textOf(tree, `${indent}general-purpose · Opus 5.5 · `)?.props?.dimColor).toBe(true);
  await ui.unmount();
});

test("a share under 75% stays dim, and from 90% it is the error colour", async ($, on) => {
  mock.clock(on, { now: NOW });
  session(on, [working("low", 228_000), working("full", 340_000)]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const tree = await ui.drawn();
  const low = textOf(tree, "context 62%");
  expect(low?.props?.color).toBe(undefined);
  expect(low?.props?.dimColor).toBe(true);
  expect(textOf(tree, "context 93%")?.props?.color).toBe("error");
  await ui.unmount();
});

test("a waiting agent has its share after what it waits for, and an ended one has none", async ($, on) => {
  mock.clock(on, { now: NOW });
  session(on, [
    working("held", 300_000, { status: "waiting" }),
    working("over", 300_000, { status: "completed" }),
    working("still", 0),
  ]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  const drawn = drawnText(await ui.drawn());
  expect(drawn).toContain("waits for its agents · context 82%");
  expect(drawn.match(/context \d+%/g)).toEqual(["context 82%"]);
  await ui.unmount();
});

test("before the session knows its limit, a row has no share and a page its plain count", async ($, on) => {
  mock.clock(on, { now: NOW });
  session(on, [working("a1", 300_000)]);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  expect(drawnText(await ui.drawn())).not.toContain("context");
  await ui.press({ key: "agent:a1" });
  expect(drawnText(await ui.drawn())).toContain("300.0k tokens");
  await ui.unmount();
});

test("a doubled count shows neither on the row nor on the page", async ($, on) => {
  mock.clock(on, { now: NOW });
  session(on, [working("a1", 309_000, { tokenSamples: [150_000, 154_000, 309_000] })]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface: "vscode" });
  expect(drawnText(await ui.drawn())).toContain("context 42%");
  await ui.press({ key: "agent:a1" });
  expect(drawnText(await ui.drawn())).toContain("154k of 367k tokens");
  await ui.unmount();
});

eachSurface("a working agent's page says its tokens of its limit", async ($, on, surface) => {
  mock.clock(on, { now: NOW });
  session(on, [working("a1", 228_000, { contextWindowSize: 200_000 })]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface });
  await ui.press({ key: "agent:a1" });
  expect(drawnText(await ui.drawn())).toContain("228k of 167k tokens");
  await ui.unmount();
});

test("an ended agent's page keeps its tokens as they were", async ($, on) => {
  mock.clock(on, { now: NOW });
  session(on, [working("a1", 228_000, { status: "completed" })]);
  await answered($);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await ui.press({ key: "agent:a1" });
  const drawn = drawnText(await ui.drawn());
  expect(drawn).toContain("228.0k tokens");
  expect(drawn).not.toContain("of 367k");
  await ui.unmount();
});
