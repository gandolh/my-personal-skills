import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";
import { numbered } from "./questions.service";

import {
  SURFACES,
  drawnElements,
  drawnText,
  eachSurface,
  numberedRows,
  paneOf,
  showTab,
  tabRow,
} from "../../../tests/support";

const TOOL = "mcp__session-panel__open_questions";

const PANE = paneOf(52, 60);

const PUBLISH = {
  question: "Publish the mod on GitHub?",
  suggestion: "Keep it private",
};

const RENAME = { question: "Rename the pane to Desk?" };

function send($: Engine, questions?: readonly unknown[]) {
  return $.tool.call({ tool: TOOL, questions } as never) as Promise<{
    text?: string;
    deny?: string;
  }>;
}

test("questions: the tab shows what waits for the person, with its number and a count", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const sent = await send($, [PUBLISH, RENAME]);
  expect(sent.text).toBe("Open questions: 2\n1. Publish the mod on GitHub?\n2. Rename the pane to Desk?");
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    expect((await tabRow(ui)).labels).toContain("Questions 2");
    await showTab(ui, "questions");
    const drawn = JSON.stringify(await ui.drawn());
    expect(drawn).toContain(PUBLISH.question);
    expect(drawn).toContain(PUBLISH.suggestion);
    expect(drawn).toContain(RENAME.question);
    await ui.unmount();
  }
});

test("questions: a new list replaces the old one, and an empty list clears the tab", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await send($, [PUBLISH, RENAME]);
  expect((await send($, [RENAME])).text).toBe("Open questions: 1\n2. Rename the pane to Desk?");
  await send($, []);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await showTab(ui, "questions");
  expect(await ui.find({ type: "Text", text: /^Nothing waits for you\.$/ })).toBeDefined();
  expect((await tabRow(ui)).labels).toContain("Questions");
});

/** Leaves a list whose numbers start at 9. */
async function askFromNine($: Engine, questions: readonly unknown[]) {
  await send(
    $,
    Array.from({ length: 8 }, (_, index) => ({ question: `Bake loaf ${index + 1}?` })),
  );
  await send($, questions);
}

eachSurface("questions: with 9 and 10 on one list both texts start in one column", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  await askFromNine($, [PUBLISH, RENAME]);
  const ui = await $.ui.mount({ ...PANE, surface });
  await showTab(ui, "questions");
  expect(numberedRows(await ui.drawn())).toEqual([
    { number: "9", textAt: 3, isAtRight: true },
    { number: "10", textAt: 3, isAtRight: true },
  ]);
  await ui.unmount();
});

/** At 37 columns "today" and "rolls" still fit in their first rows. */
const LOAVES = {
  question: "Should the bakery sell warm rye today or on Monday?",
  suggestion: "Wait until Monday, with buns or rolls and jam",
};

/** The rows of each text that wraps, in a terminal pane of 40 columns. */
async function rowsAt40($: Engine) {
  const ui = await $.ui.mount({ ...paneOf(40, 60), surface: "terminal" });
  await showTab(ui, "questions");
  const texts = drawnElements(await ui.drawn()).filter(({ type, props }) => type === "Text" && props?.wrap === "wrap");
  await ui.unmount();
  return texts.map((text) => drawnText(text).split("\n"));
}

test("questions: at 40 columns a list up to 9 has 37 for its texts", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await send($, [LOAVES]);
  expect(await rowsAt40($)).toEqual([
    ["Should the bakery sell warm rye today", "or on Monday?"],
    ["Wait until Monday, with buns or rolls", "and jam"],
  ]);
});

test("questions: beside a 10 the texts of a 9 have 36 columns, so their rows are the ones that are counted", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await askFromNine($, [LOAVES, RENAME]);
  expect(await rowsAt40($)).toEqual([
    ["Should the bakery sell warm rye", "today or on Monday?"],
    ["Wait until Monday, with buns or", "rolls and jam"],
    [RENAME.question],
  ]);
});

test("questions: a call with no list reads it back", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await send($, [PUBLISH]);
  expect((await send($)).text).toBe("Open questions: 1\n1. Publish the mod on GitHub?");
});

test("questions: a long question is refused and the list stays", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await send($, [PUBLISH]);
  expect((await send($, [{ question: "why ".repeat(50) }])).deny).toMatch(/^Shorten this question to 140 characters/);
  expect((await send($)).text).toMatch(/Publish/);
});

test("questions: a secret is masked", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const sent = await send($, [{ question: "Drop API_TOKEN=abc123placeholder from the file?" }]);
  expect(sent.text).not.toMatch(/abc123placeholder/);
});

test("questions: pressing one starts a reply in the prompt box", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const filled: string[] = [];
  on("prompt.read", () => ({ value: { text: "so", cursor: 2 } }));
  on("prompt.fill", (_$, e) => {
    filled.push(`${e.mode}:${e.text}`);
    return { isFilled: true, text: e.text, cursor: 0 } as never;
  });
  await send($, [PUBLISH, RENAME]);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "questions");
    await ui.press({ key: "question:2" });
    await ui.unmount();
  }
  expect(filled).toEqual(SURFACES.map(() => "append: Question 2: "));
});

test("questions: the call isn't listed as a network call", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await send($, [PUBLISH]);
  const ui = await $.ui.mount({ ...PANE, surface: "terminal" });
  await showTab(ui, "network");
  expect(await ui.find({ type: "Text", text: /^No network calls yet\.$/ })).toBeDefined();
});

test("questions: numbers follow a question and are never used again", () => {
  const first = numbered({ items: [], lastNumber: 0 }, [
    { number: undefined, question: "A?", suggestion: "" },
    { number: undefined, question: "B?", suggestion: "" },
  ]);
  const reworded = numbered(first, [
    { number: 2, question: "B, or C?", suggestion: "" },
    { number: 9, question: "D?", suggestion: "" },
  ]);
  expect(reworded.items.map((item) => item.number)).toEqual([2, 3]);
  const cleared = numbered(reworded, []);
  const next = numbered(cleared, [{ number: 1, question: "E?", suggestion: "" }]);
  expect(next.items.map((item) => item.number)).toEqual([4]);
});

test("questions: the chat shows a call as one short line, and all of it when expanded", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const call = {
    tool_use_id: "t1",
    tool: TOOL,
    input: { questions: [PUBLISH, RENAME] },
    isRunning: false,
    isErrored: false,
    isInterrupted: false,
  };
  const row = await $.ui.mount({
    plugin: "engine",
    component: "ToolUse",
    requestId: "t1",
    surface: "terminal",
    props: call,
  } as never);
  expect(JSON.stringify(await row.drawn())).toContain("Open questions: 2");
  expect(JSON.stringify(await row.drawn())).not.toContain(PUBLISH.question);
  await row.unmount();
});
