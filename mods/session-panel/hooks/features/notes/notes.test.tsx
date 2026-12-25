import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import type { DrawnElement } from "../../../tests/support";
import {
  answerTools,
  drawnElements,
  drawnText,
  eachSurface,
  keptFromBefore,
  numberedRows,
  paneOf,
  showTab,
  tabRow,
} from "../../../tests/support";

const TOOL = "mcp__session-panel__notes";

const QUESTIONS_TOOL = "mcp__session-panel__open_questions";

/** The owner's pane, with 22 rows for a list: two of tabs, a blank one and one of limits go off. */
const PANE = { ...paneOf(40, 26), surface: "terminal" } as const;

const CSV = { kind: "assumed", note: "the export stays CSV only" };

const DRAFTS = { kind: "think", note: "what happens to a deleted user's drafts" };

const QUIET = { kind: "refine", note: "the quiet hours: weekends have no rule yet" };

const PRICES = { kind: "remember", note: "to check the price list before Friday" };

/** With its kind's word it takes three rows of 35 characters. */
const LONG = {
  kind: "refine",
  note: "the seating plan so that nobody has to walk past the oven to reach the jam jars",
};

/** Notes as a model may send them, with and without the "to" of a reminder, and how each one reads. */
const REMINDERS = [
  { sent: { kind: "remember", note: "talk to the baker" }, bold: "Remember", reads: "Remember to talk to the baker" },
  { sent: { kind: "remember", note: "to buy prunes" }, bold: "Remember", reads: "Remember to buy prunes" },
  { sent: { kind: "remember", note: "To sweep the oven" }, bold: "Remember", reads: "Remember to sweep the oven" },
  { sent: { kind: "remember", note: "today's rye first" }, bold: "Remember", reads: "Remember to today's rye first" },
  { sent: { kind: "assumed", note: "to be CSV only" }, bold: "Assumed", reads: "Assumed to be CSV only" },
];

type Sent = { add?: unknown; done?: unknown };

function call($: Engine, sent: Sent = {}) {
  return $.tool.call({ tool: TOOL, ...sent } as never) as Promise<{ text?: string; deny?: string }>;
}

/** Puts so many short notes on the list, three with a call. */
async function fill($: Engine, count: number, note = CSV) {
  for (let left = count; left > 0; left -= 3) {
    await call($, { add: Array.from({ length: Math.min(3, left) }, () => note) });
  }
}

async function openNotes($: Engine, columns = 40) {
  const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: columns } });
  await showTab(ui, "notes");
  return ui;
}

/** The keys of the notes on the page, from the top. */
async function notesOn(ui: Awaited<ReturnType<typeof openNotes>>): Promise<string[]> {
  const buttons = await ui.findAll({ type: "Button" });
  return buttons.map(({ props }) => String(props.key)).filter((key) => key.startsWith("note:"));
}

/** Each text of the tree that wraps: its bold part, and all of it. */
function sentences(tree: unknown): { bold: string; all: string }[] {
  return drawnElements(tree)
    .filter(({ type, props }) => type === "Text" && props?.wrap === "wrap")
    .map((text) => {
      const bold = drawnElements(text.children).filter((part: DrawnElement) => part.props?.bold === true);
      return { bold: drawnText(bold), all: drawnText(text) };
    });
}

test("notes: an add gets the next number, and a number taken off is never given again", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  expect((await call($, { add: [CSV] })).text).toBe("Added 1. On the list: 1.");
  expect((await call($, { add: [DRAFTS, QUIET] })).text).toBe("Added 2 3. On the list: 1 2 3.");
  expect((await call($, { done: [3] })).text).toBe("On the list: 1 2.");
  expect((await call($, { add: [PRICES] })).text).toBe("Added 4. On the list: 1 2 4.");
  expect((await call($, { done: [1, 2, 4] })).text).toBe("No notes.");
  expect((await call($, { add: [CSV] })).text).toBe("Added 5. On the list: 5.");
});

test("notes: a call with neither reads the list, the newest first", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await call($, { add: [CSV, DRAFTS, QUIET] });
  await call($, { add: [PRICES] });
  const all = [
    "Notes: 4",
    "4. Remember to check the price list before Friday",
    "3. Refine the quiet hours: weekends have no rule yet",
    "2. Think about what happens to a deleted user's drafts",
    "1. Assumed the export stays CSV only",
  ].join("\n");
  expect((await call($)).text).toBe(all);
  expect((await call($, { add: [], done: [] })).text).toBe(all);
});

test("notes: a number that is not on the list changes nothing and refuses nothing", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await call($, { add: [CSV, DRAFTS] });
  expect(await call($, { done: [7] })).toMatchObject({ text: "On the list: 1 2." });
  expect((await call($, { done: [7, 1] })).text).toBe("On the list: 2.");
});

test("notes: the tenth is refused with the list, and nothing changes", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 8);
  await call($, { add: [PRICES] });
  const { deny } = await call($, { add: [QUIET] });
  expect(deny?.split("\n").slice(0, 3)).toEqual([
    "Nine notes are on the list. Take one off with done first:",
    "9. Remember to check the price list before Friday",
    "8. Assumed the export stays CSV only",
  ]);
  expect(deny?.split("\n")).toHaveLength(10);
  expect((await call($)).text).toMatch(/^Notes: 9\n9\. Remember/);
  // The number of the refused note was not used.
  expect((await call($, { done: [1], add: [QUIET] })).text).toBe("Added 10. On the list: 2 3 4 5 6 7 8 9 10.");
});

test("notes: done and add in one call make room first, and change everything or nothing", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 9);
  const short = await call($, { done: [1], add: [QUIET, PRICES] });
  expect(short.deny).toMatch(/^Nine notes are on the list\. Take 2 off with done first:\n9\. /);
  expect((await call($)).text).toMatch(/^Notes: 9\n/);
  const { text } = await call($, { done: [1, 2], add: [QUIET, PRICES] });
  expect(text).toBe("Added 10 11. On the list: 3 4 5 6 7 8 9 10 11.");
  await call($, { done: [3] });
  expect((await call($, { add: [CSV, CSV] })).deny).toMatch(
    /^Nine notes fit on the list\. Take one off with done first:\n11\. /,
  );
});

test("notes: what does not fit is refused with a sentence that says what to do", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await call($, { add: [CSV] });
  const kinds = "Each note needs a kind (assumed, think, refine, remember) and a note.";
  const refused = async (add: unknown) => (await call($, { add, done: [1] })).deny;
  expect(await refused([DRAFTS, { kind: "todo", note: "bake the bread" }])).toBe(kinds);
  expect(await refused([{ note: "bake the bread" }])).toBe(kinds);
  expect(await refused([{ kind: "toString", note: "bake the bread" }])).toBe(kinds);
  expect(await refused([{ kind: "think", note: "  " }])).toBe(kinds);
  expect(await refused(["bake the bread"])).toBe(kinds);
  expect(await refused([CSV, CSV, CSV, CSV])).toBe("add takes three notes at most.");
  expect(await refused([{ kind: "think", note: "b".repeat(81) }])).toBe(
    `Shorten this note to 80 characters: "${"b".repeat(81)}"`,
  );
  expect(await refused("bake the bread")).toBe("add takes a list of notes.");
  expect((await call($, { done: 1 })).deny).toBe("done takes a list of numbers.");
  // Not one of them took note 1 off or put another one on.
  expect((await call($)).text).toBe("Notes: 1\n1. Assumed the export stays CSV only");
  expect((await call($, { add: [{ kind: "think", note: "b".repeat(80) }] })).text).toBe("Added 2. On the list: 1 2.");
});

test("notes: white space becomes one space, and a key is masked on the list, in the tab and in the chat", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const secret = { kind: "remember", note: " to drop\n  API_TOKEN=abc123placeholder  from the file" };
  await call($, { add: [secret] });
  expect((await call($)).text).toBe("Notes: 1\n1. Remember to drop API_TOKEN=**** from the file");
  const ui = await openNotes($);
  expect(drawnText(await ui.drawn())).not.toMatch(/abc123placeholder/);
  expect(drawnText(await ui.drawn())).toMatch(/API_TOKEN=\*{4}/);
  await ui.unmount();
  expect(await chatRow($, { add: [secret] })).toBe("Noted: Remember to drop API_TOKEN=**** from the file");
});

test("notes: the tool is for the main conversation alone, and only where a pane can show", async ($, on) => {
  let surfaces: readonly string[] = ["terminal"];
  on("session.surfaces", () => ({ value: surfaces as never }));
  on("tool.offer", () => ({ isOffered: true }));
  const offer = (more: { agentId?: string } = {}) => $.tool.offer({ tool: TOOL, ...more } as never);
  expect(await offer()).toEqual({ isOffered: true });
  expect(await offer({ agentId: "a1" })).toEqual({ isOffered: false });
  surfaces = [];
  expect(await offer()).toEqual({ isOffered: false });
});

test("notes: the session starts with the tool on offer, in words that cost no more than they have to", async ($, on) => {
  const tools: { name: string; description: string; isDeferred?: boolean }[] = [];
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("command.register", (_$, e) => ({ value: { command: e.name } }));
  on("tool.register", (_$, e) => {
    tools.push(e);
    return { value: { tool: `mcp__session-panel__${e.name}` } };
  });
  mock.clock(on);
  await $.session.start({ cwd: "/", surface: "vscode", isInteractive: true });
  const notes = tools.find(({ name }) => name === "notes");
  // Held back until it is searched for, Claude would not know when to call it.
  expect(notes?.isDeferred).toBe(false);
  expect(notes?.description.length).toBeLessThanOrEqual(1200);
});

test("notes: they are kept with the conversation, so that a resume brings them back", async ($, on) => {
  const kept: unknown[] = [];
  on("state.set", { plugin: "session-panel", key: "notes" }, (_$, e, next) => {
    kept.push(e.lasts);
    return next(e);
  });
  await call($, { add: [CSV] });
  expect(kept).toEqual(["transcript"]);
});

eachSurface("notes: an empty tab says so, and its label has no count", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  const ui = await $.ui.mount({ ...PANE, surface });
  await showTab(ui, "notes");
  expect(await ui.find({ type: "Text", text: /^No notes\.$/ })).toBeDefined();
  expect(await tabRow(ui)).toMatchObject({ chosen: "✎" });
  expect((await tabRow(ui)).labels.at(-1)).toBe("✎");
  await ui.unmount();
});

eachSurface(
  "notes: the newest stands first, each with its number and its kind's words in bold",
  async ($, on, surface) => {
    mock.clock(on, { now: 1_000_000 });
    await call($, { add: [CSV, DRAFTS, QUIET] });
    await call($, { add: [PRICES] });
    const ui = await $.ui.mount({ ...paneOf(60, 40), surface });
    await showTab(ui, "notes");
    const drawn = await ui.drawn();
    expect(sentences(drawn)).toEqual([
      { bold: "Remember", all: "Remember to check the price list before Friday" },
      { bold: "Refine", all: "Refine the quiet hours: weekends have no rule yet" },
      { bold: "Think about", all: "Think about what happens to a deleted user's drafts" },
      { bold: "Assumed", all: "Assumed the export stays CSV only" },
    ]);
    const numbers = drawnElements(drawn).filter(({ type, props }) => type === "Text" && props?.dimColor === true);
    expect(numbers.map(drawnText).filter((text) => /^\d$/.test(text))).toEqual(["4", "3", "2", "1"]);
    expect((await tabRow(ui)).labels.at(-1)).toBe("✎ 4");
    await ui.unmount();
  },
);

eachSurface(
  "notes: a reminder has one plain 'to', the same in the tab, in the tool's answer and in the chat",
  async ($, on, surface) => {
    mock.clock(on, { now: 1_000_000 });
    for (const { sent } of REMINDERS) {
      await call($, { add: [sent] });
    }
    const shown = [...REMINDERS].reverse();
    const ui = await $.ui.mount({ ...paneOf(60, 40), surface });
    await showTab(ui, "notes");
    expect(sentences(await ui.drawn())).toEqual(shown.map(({ bold, reads }) => ({ bold, all: reads })));
    await ui.unmount();
    expect((await call($)).text?.split("\n").slice(1)).toEqual(
      shown.map(({ reads }, index) => `${shown.length - index}. ${reads}`),
    );
    for (const { sent, reads } of REMINDERS) {
      expect(await chatRow($, { add: [sent] })).toBe(`Noted: ${reads}`);
    }
  },
);

test("notes: reminders kept from 1.17.0 read right too, with a 'to' of their own and without", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const items = [
    { number: 1, kind: "remember", note: "feed the starter" },
    { number: 2, kind: "remember", note: "to buy prunes" },
  ];
  keptFromBefore(on, { notes: { shape: "notes-1", value: { items, lastNumber: 2 } } });
  expect((await call($)).text).toBe("Notes: 2\n2. Remember to buy prunes\n1. Remember to feed the starter");
  const ui = await openNotes($);
  expect(sentences(await ui.drawn()).map(({ all }) => all)).toEqual([
    "Remember to buy prunes",
    "Remember to feed the starter",
  ]);
  await ui.unmount();
});

test("notes: at 40 columns a text has 35 of them, so its rows are the ones that are counted", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  // With one column more "euro" would still fit in its first row.
  await call($, { add: [{ kind: "assumed", note: "prices show with tax in euro everywhere" }, LONG] });
  const ui = await openNotes($);
  expect(sentences(await ui.drawn()).map(({ all }) => all.split("\n"))).toEqual([
    ["Refine the seating plan so that", "nobody has to walk past the oven to", "reach the jam jars"],
    ["Assumed prices show with tax in", "euro everywhere"],
  ]);
  await ui.unmount();
});

eachSurface("notes: with 9 and 10 on one list both texts start in one column", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 9);
  await call($, { done: [1, 2, 3, 4, 5, 6, 7, 8], add: [CSV] });
  const ui = await $.ui.mount({ ...PANE, surface });
  await showTab(ui, "notes");
  expect(numberedRows(await ui.drawn())).toEqual([
    { number: "10", textAt: 3, isAtRight: true },
    { number: "9", textAt: 3, isAtRight: true },
  ]);
  await ui.unmount();
});

test("notes: beside a 10 the text of a 9 has 34 columns, so its rows are the ones that are counted", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 8);
  // With one column more "lei" would still fit in its first row.
  const prices = { kind: "assumed", note: "prices show with tax in lei everywhere" };
  await call($, { done: [1, 2, 3, 4, 5, 6, 7], add: [prices, prices] });
  const ui = await openNotes($);
  const rows = ["Assumed prices show with tax in", "lei everywhere"];
  expect(sentences(await ui.drawn()).map(({ all }) => all.split("\n"))).toEqual([rows, rows, [`Assumed ${CSV.note}`]]);
  await ui.unmount();
});

test("notes: turning from a page with a 10 to one with short numbers moves no text sideways", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 9, LONG);
  await call($, { done: [1], add: [LONG] });
  const ui = await openNotes($);
  expect(numberedRows(await ui.drawn()).map(({ number }) => number)).toEqual(["10", "9", "8", "7", "6", "5", "4"]);
  await ui.press({ key: "page:older" });
  expect(numberedRows(await ui.drawn())).toEqual([
    { number: "3", textAt: 3, isAtRight: true },
    { number: "2", textAt: 3, isAtRight: true },
  ]);
  await ui.unmount();
});

test("notes: on a list up to 9 a number's box has no width, and the text starts right after it", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 9);
  const ui = await openNotes($);
  const rows = drawnElements(await ui.drawn());
  const boxes = rows.filter(({ type, children }) => type === "Box" && /^\d$/.test(drawnText(children ?? [])));
  expect(boxes.map(({ props }) => props)).toEqual(Array.from({ length: 9 }, () => ({ flexShrink: 0 })));
  expect(numberedRows(await ui.drawn()).map(({ textAt }) => textAt)).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2]);
  await ui.unmount();
});

eachSurface("notes: a press on one starts a reply after what is typed there already", async ($, on, surface) => {
  mock.clock(on, { now: 1_000_000 });
  const filled: string[] = [];
  let draft = "so";
  on("prompt.read", () => ({ value: { text: draft, cursor: draft.length } }));
  on("prompt.fill", (_$, e) => {
    filled.push(`${e.mode}:${e.text}`);
    return { isFilled: true, text: e.text, cursor: 0 } as never;
  });
  await call($, { add: [CSV, DRAFTS] });
  const ui = await $.ui.mount({ ...PANE, surface });
  await showTab(ui, "notes");
  await ui.press({ key: "note:2" });
  draft = "";
  await ui.press({ key: "note:1" });
  expect(filled).toEqual(["append: Note 2: ", "append:Note 1: "]);
  expect((await tabRow(ui)).labels.at(-1)).toBe("✎ 2");
  await ui.unmount();
});

eachSurface(
  "notes: a press on its mark takes one off, and Claude reads it in the next answer",
  async ($, on, surface) => {
    mock.clock(on, { now: 1_000_000 });
    await call($, { add: [CSV, DRAFTS, QUIET] });
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "notes");
    expect((await tabRow(ui)).labels.at(-1)).toBe("✎ 3");
    expect((await ui.find({ key: "note-off:2" }))?.text.trim()).toBe("✕");
    await ui.press({ key: "note-off:2" });
    expect((await tabRow(ui)).labels.at(-1)).toBe("✎ 2");
    expect(sentences(await ui.drawn()).map(({ bold }) => bold)).toEqual(["Refine", "Assumed"]);
    expect((await call($, { add: [PRICES] })).text).toBe("Added 4. On the list: 1 3 4.");
    await ui.unmount();
  },
);

test("notes: nine of three rows turn by page in a room of 22 rows, and none is split", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await fill($, 9, LONG);
  const ui = await openNotes($);
  expect(await notesOn(ui)).toEqual(["note:9", "note:8", "note:7", "note:6", "note:5", "note:4", "note:3"]);
  // Seven of three rows fill the 21 over the row that turns: with a blank row between two there would be five.
  expect((await ui.find({ key: "page:older" }))?.text).toBe("2 older ›");
  await ui.press({ key: "page:older" });
  expect(await notesOn(ui)).toEqual(["note:2", "note:1"]);
  expect((await ui.find({ key: "page:newer" }))?.text).toBe("‹ newer");
  await ui.unmount();
});

test("notes: they never put the main conversation under Needs you", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await call($, { add: [CSV, DRAFTS] });
  const ui = await $.ui.mount(PANE);
  expect(drawnText(await ui.drawn())).toMatch(/Main conversation/);
  expect(drawnText(await ui.drawn())).not.toMatch(/Needs you/);
  // An open question does, so the page is able to show the heading here.
  await $.tool.call({ tool: QUESTIONS_TOOL, questions: [{ question: "Bake two loaves?" }] } as never);
  expect(drawnText(await ui.drawn())).toMatch(/Needs you/);
  await ui.unmount();
});

test("notes: a session kept from 1.14.0 has no list, and shows the empty tab", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const asked = { items: [{ number: 1, question: "Bake two loaves?", suggestion: "" }], lastNumber: 1 };
  keptFromBefore(on, {
    pane: { shape: "pane-7", value: { tab: "questions", folded: [] } },
    questions: { shape: "questions-1", value: asked },
  });
  const ui = await $.ui.mount(PANE);
  expect(await tabRow(ui)).toEqual({
    labels: ["Agents", "Files", "Network", "✿", "Questions 1", "✎"],
    chosen: "Questions 1",
  });
  await showTab(ui, "notes");
  expect(await ui.find({ type: "Text", text: /^No notes\.$/ })).toBeDefined();
  await ui.unmount();
});

test("notes: a kept note of a kind the pane has no words for is left out, and the numbers go on", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const items = [
    { number: 2, kind: "todo", note: "to bake two loaves" },
    { number: 3, ...CSV },
  ];
  keptFromBefore(on, { notes: { shape: "notes-1", value: { items, lastNumber: 3 } } });
  expect((await call($)).text).toBe("Notes: 1\n3. Assumed the export stays CSV only");
  expect((await call($, { add: [DRAFTS] })).text).toBe("Added 4. On the list: 3 4.");
});

test("notes: the call isn't listed as a network call", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  answerTools(on);
  await call($, { add: [CSV] });
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "network");
  expect(await ui.find({ type: "Text", text: /^No network calls yet\.$/ })).toBeDefined();
  // A call to another server is listed, so the page is able to show one here.
  await $.tool.call({ tool: "mcp__bakery__list_orders" } as never);
  expect(await ui.find({ type: "Text", text: /list_orders/ })).toBeDefined();
  expect(await ui.find({ type: "Text", text: /^No network calls yet\.$/ })).toBeUndefined();
  await ui.unmount();
});

type RowState = { isErrored?: boolean; isExpanded?: boolean };

/** What the chat shows for a call; "drawn by Claude Code" where the mod leaves it alone. */
async function chatRow($: Engine, input: Sent, state: RowState = {}, component = "ToolUse"): Promise<string> {
  const props = { tool_use_id: "t1", tool: TOOL, input, output: "", isRunning: false, isErrored: false, ...state };
  const row = await $.ui.mount({
    plugin: "engine",
    component,
    requestId: "t1",
    surface: "terminal",
    props: { ...props, isInterrupted: false },
  } as never);
  const texts = drawnElements(await row.drawn()).filter(({ type }) => type === "Text");
  await row.unmount();
  expect(texts.every(({ props: look }) => look?.dimColor === true)).toBe(true);
  return texts.map(drawnText).join("\n");
}

/** Claude Code's own drawing of a tool's row, which the test kit has none of. */
function drawByClaudeCode(on: On) {
  on("ui.render", { component: "ToolUse" }, ($, e) => {
    const { Text } = $.ui.resolve(e);
    return <Text dimColor>drawn by Claude Code</Text>;
  });
  on("ui.render", { component: "ToolResult" }, ($, e) => {
    const { Text } = $.ui.resolve(e);
    return <Text dimColor>drawn by Claude Code</Text>;
  });
}

test("notes: in the chat a call is one dim line for each note, or says what it took off or read", async ($) => {
  expect(await chatRow($, { add: [CSV, PRICES], done: [1] })).toBe(
    "Noted: Assumed the export stays CSV only\nNoted: Remember to check the price list before Friday",
  );
  expect(await chatRow($, { done: [1, 4] })).toBe("Took 2 notes off");
  expect(await chatRow($, { add: [], done: [4] })).toBe("Took 1 note off");
  expect(await chatRow($, {})).toBe("Read the notes");
  expect(await chatRow($, {}, {}, "ToolResult")).toBe("");
});

test("notes: Claude Code draws a refused call and an expanded one itself", async ($, on) => {
  drawByClaudeCode(on);
  const own = "drawn by Claude Code";
  for (const component of ["ToolUse", "ToolResult"]) {
    expect(await chatRow($, { add: [CSV] }, { isErrored: true }, component)).toBe(own);
    expect(await chatRow($, { add: [CSV] }, { isExpanded: true }, component)).toBe(own);
    expect(await chatRow($, { add: [CSV] }, {}, component)).not.toBe(own);
  }
  // Nothing in it can be written as a note.
  expect(await chatRow($, { add: [{ kind: "todo" }] })).toBe(own);
});
