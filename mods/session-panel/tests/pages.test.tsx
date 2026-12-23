import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import type { Drawn, DrawnElement } from "./support";
import {
  SURFACES,
  answerTools,
  drawnElements,
  drawnText,
  keptFromBefore,
  listedAgent,
  paneOf,
  showNetwork,
  showTab,
} from "./support";

const NOW = Date.parse("2026-12-23T10:00:00Z");

/** Two rows of tabs, a blank one and one that says no limits are known leave a list 22 rows. */
const ROOM = 22;

const PANE = { ...paneOf(44, ROOM + 4), surface: "terminal" } as const;

type Ui = Pick<Drawn, "findAll"> & { find: (query: { key: string }) => Promise<{ text: string } | undefined> };

function openSession(on: On) {
  on("session.root", () => ({ value: "/repo" }));
  return mock.clock(on, { now: NOW });
}

/** 27 files in four folders: 8 recipes, 3 in the root with a failure, then 8 of data and 8 of the ui. */
async function touchFiles($: Engine, on: On) {
  const clock = openSession(on);
  on("tool.call", (_$, e) => {
    const failed = "file_path" in e && e.file_path === "/repo/missing.md";
    const text = failed ? "File does not exist. ".repeat(6).trim() : "ok";
    return failed ? { result: text, text, isError: true } : { result: text, text };
  });
  const numbered = (name: string) => Array.from({ length: 8 }, (_, index) => name.replace("#", String(index + 1)));
  const names = [
    ...numbered("app/recipe-#.ts"),
    ...["notes.md", "plan.md", "missing.md"],
    ...numbered("app/data/data-#.json"),
    ...numbered("app/ui/ui-part-#.ts"),
  ];
  for (const name of names) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Read", file_path: `/repo/${name}` });
  }
}

/** The names of the files on the page, from the top. */
async function filesOn(ui: Ui): Promise<string[]> {
  const buttons = await ui.findAll({ type: "Button" });
  return buttons.map(({ props }) => String(props.key)).filter((key) => key.startsWith("file:"));
}

async function headings(ui: Ui): Promise<string[]> {
  const buttons = await ui.findAll({ type: "Button" });
  return buttons.filter(({ props }) => /^(folder|group|mcp):/.test(String(props.key))).map(({ text }) => text.trim());
}

/** What the row that turns the page says at its left and its right end. */
async function turnRow(ui: Ui): Promise<string[]> {
  const labels = await Promise.all(["page:newer", "page:older"].map((key) => ui.find({ key })));
  return labels.map((button) => button?.text ?? "");
}

/** The box a page of a list is drawn in: its height, and the height of all of it but the row that turns. */
function pageBox(tree: unknown): unknown[] {
  const boxes = drawnElements(tree).filter(({ type, props }) => type === "Box" && props?.height !== undefined);
  const page = boxes.find((box) => box.children?.some((child) => (child as DrawnElement).props?.overflow === "hidden"));
  return [page?.props?.height, (page?.children?.[0] as DrawnElement | undefined)?.props?.height];
}

test("files: 27 files in four folders give two pages, and every file stands on exactly one", async ($, on) => {
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  const first = await filesOn(ui);
  expect(first).toHaveLength(15);
  // The failure of the project's root comes first.
  expect(first[0]).toBe("file:missing.md");
  expect(await headings(ui)).toEqual(["▾ Project root  3 · 16s", "▾ app/ui  8 · now", "▾ app/data  8 · 8s"]);
  expect(await turnRow(ui)).toEqual(["", "12 older ›"]);
  expect(pageBox(await ui.drawn())).toEqual([ROOM, ROOM - 1]);

  await ui.press({ key: "page:older" });
  const second = await filesOn(ui);
  // The folder that goes on repeats its heading.
  expect(await headings(ui)).toEqual(["▾ app/data  8 · 8s", "▾ app  8 · 19s"]);
  expect(await turnRow(ui)).toEqual(["‹ newer", ""]);
  expect(pageBox(await ui.drawn())).toEqual([ROOM, ROOM - 1]);
  expect(second).toHaveLength(12);
  expect(new Set([...first, ...second]).size).toBe(27);

  await ui.press({ key: "page:newer" });
  expect(await filesOn(ui)).toEqual(first);
  await ui.unmount();
});

test("the keys of the two ends are p and n", async ($, on) => {
  await touchFiles($, on);
  const ui = await $.ui.mount({ ...PANE, ...paneOf(44, 16), surface: "terminal" });
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  const keys = await Promise.all(["page:newer", "page:older"].map((key) => ui.find({ key })));
  expect(keys.map((button) => button?.props.hotkey)).toEqual(["p", "n"]);
  await ui.unmount();
});

test("files: a failure's reason is one row in the terminal, and two elsewhere", async ($, on) => {
  await touchFiles($, on);
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    const reason = await ui.find({ type: "Text", text: /^File does not exist\./ });
    expect(reason?.text.split("\n")).toHaveLength(surface === "terminal" ? 1 : 2);
    if (surface === "terminal") {
      // A row that is a button stands one column in, and the reason stands under its name.
      const under = drawnElements(await ui.drawn()).find((element) => drawnText(element).startsWith("File does not"));
      expect(under?.props?.paddingLeft).toBe(1);
    }
    await ui.unmount();
  }
});

test("other surfaces scroll the whole pane, so they draw every file and no page", async ($, on) => {
  await touchFiles($, on);
  for (const surface of ["vscode", "desktop", "mobile"] as const) {
    const ui = await $.ui.mount({ ...PANE, surface });
    await showTab(ui, "files");
    const drawn = drawnText(await ui.drawn());
    expect(drawn.match(/(recipe|data|ui-part)-\d\./g)).toHaveLength(24);
    expect(await turnRow(ui)).toEqual(["", ""]);
    await ui.unmount();
  }
});

test("a tab that was on page two opens on page one when it is chosen again, also while it shows", async ($, on) => {
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  await showTab(ui, "agents");
  await showTab(ui, "files");
  expect(await turnRow(ui)).toEqual(["", "12 older ›"]);
  await ui.press({ key: "page:older" });
  await showTab(ui, "files");
  expect(await turnRow(ui)).toEqual(["", "12 older ›"]);
  await ui.unmount();
});

test("Back from an open file leads to the page the press came from", async ($, on) => {
  on("fs.read", () => ({ value: "one" }));
  on("ui.open", () => ({ value: { isPlaced: true } }));
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  await ui.press({ key: "file:app/recipe-1.ts" });
  expect(await turnRow(ui)).toEqual(["", ""]);
  await ui.press({ key: "preview:back" });
  expect(await turnRow(ui)).toEqual(["‹ newer", ""]);
  await ui.unmount();
});

test("a folded folder counts as one in the number of what is left", async ($, on) => {
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  await ui.press({ key: "folder:app" });
  await ui.press({ key: "page:newer" });
  // Four files of data, and the folder that is folded.
  expect(await turnRow(ui)).toEqual(["", "5 older ›"]);
  await ui.unmount();
});

test("a list that got shorter shows its last page, and one page has no row that turns", async ($, on) => {
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  await ui.press({ key: "folder:app/data" });
  // 5 + 9 + 9 rows, a folded heading and three blank ones are still too many.
  expect(await headings(ui)).toEqual(["▾ app  8 · 19s"]);
  await ui.press({ key: "folder:app" });
  // Both folded, everything stands on one page.
  expect(await headings(ui)).toHaveLength(4);
  expect(await turnRow(ui)).toEqual(["", ""]);
  await ui.unmount();
});

function agentsOf(working: number, done: number) {
  const of = (count: number, status: "running" | "completed", start: number) =>
    Array.from({ length: count }, (_, index) =>
      listedAgent({
        id: `${status}${index}`,
        status,
        description: `Task ${status} ${index}`,
        label: status === "running" ? "sleep 100" : "",
        startTime: start - index * 1000,
      }),
    );
  return [...of(working, "running", NOW - 5000), ...of(done, "completed", NOW - 60_000)];
}

test("agents: 2 at work and 8 that ended fit one page", async ($, on) => {
  openSession(on);
  on("agent.list", () => ({ value: agentsOf(2, 8) }));
  const ui = await $.ui.mount(PANE);
  expect((drawnText(await ui.drawn()).match(/Task completed/g) ?? []).length).toBe(8);
  expect(await turnRow(ui)).toEqual(["", ""]);
  await ui.unmount();
});

test("agents: more than fit turn by page, and Back from one leads to its page of the list", async ($, on) => {
  openSession(on);
  on("agent.list", () => ({ value: agentsOf(2, 30) }));
  const ui = await $.ui.mount(PANE);
  // 7 rows of agents at work and a blank one, then a heading and 12 that ended. 18 and the main conversation are left.
  expect(await turnRow(ui)).toEqual(["", "19 older ›"]);
  await ui.press({ key: "page:older" });
  expect(drawnText(await ui.drawn())).toContain("Done 30");
  expect(await ui.find({ key: "agent:completed12" })).toBeDefined();
  expect(await ui.find({ key: "agent:completed11" })).toBeUndefined();
  await ui.press({ key: "agent:completed12" });
  await ui.press({ key: "agents:back" });
  expect(await ui.find({ key: "agent:completed12" })).toBeDefined();
  await ui.unmount();
});

/** A pane whose list has this many rows. */
function paneWithRoom(rows: number) {
  return { ...paneOf(44, rows + 4), surface: "terminal" } as const;
}

/** What the row that turns says on each page, from the first. */
async function turnRows(ui: Ui & Pick<Drawn, "press">): Promise<string[][]> {
  const rows = [await turnRow(ui)];
  while ((await ui.find({ key: "page:older" })) !== undefined) {
    await ui.press({ key: "page:older" });
    rows.push(await turnRow(ui));
  }
  return rows;
}

/** The texts in the row that turns, without its buttons. */
function besideTurns(tree: unknown): string {
  const rows = drawnElements(tree).filter(({ props }) => props?.justifyContent === "space-between");
  return drawnText(rows.at(-1));
}

test("agents: a note about those left out never stands alone on a page, and is not counted", async ($, on) => {
  openSession(on);
  on("agent.list", () => ({ value: agentsOf(0, 70) }));
  // 22 rows on a page: 21 agents, 21 more, then 18, a blank row and the two of the main conversation.
  const ui = await $.ui.mount(paneWithRoom(23));
  expect(besideTurns(await ui.drawn())).toBe("");
  expect(await turnRows(ui)).toEqual([
    ["", "40 older ›"],
    ["‹ newer", "19 older ›"],
    ["‹ newer", ""],
  ]);
  const last = await ui.drawn();
  expect(drawnText(last)).toContain("Main conversation");
  expect(besideTurns(last)).toBe("10 older agents not shown");
  await ui.unmount();
});

test("agents: with one page the note is a row under the list, or the last row where that is all there is", async ($, on) => {
  openSession(on);
  on("agent.list", () => ({ value: agentsOf(0, 61) }));
  // 61 rows of agents, a blank one, two of the main conversation, a blank one and the note.
  const ui = await $.ui.mount(paneWithRoom(66));
  expect(pageBox(await ui.drawn())).toEqual([undefined, undefined]);
  expect(drawnText(await ui.drawn())).toContain("Main conversation1 older agent not shown");
  await ui.unmount();
  const lower = await $.ui.mount(paneWithRoom(65));
  expect(await turnRow(lower)).toEqual(["", ""]);
  expect(pageBox(await lower.drawn())).toEqual([65, 64]);
  expect(besideTurns(await lower.drawn())).toBe("1 older agent not shown");
  await lower.unmount();
  // The list alone fits these 64 rows, but the row with the note takes one of them.
  const lowest = await $.ui.mount(paneWithRoom(64));
  expect(await turnRows(lowest)).toEqual([
    ["", "1 older ›"],
    ["‹ newer", ""],
  ]);
  expect(besideTurns(await lowest.drawn())).toBe("1 older agent not shown");
  await lowest.unmount();
});

test("files: a note about those left out stands in the row that turns, on the last page", async ($, on) => {
  const clock = openSession(on);
  answerTools(on);
  for (let number = 1; number <= 153; number += 1) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Read", file_path: `/repo/data/data-${number}.json` });
  }
  // 150 files at 25 on a page fill six pages.
  const ui = await $.ui.mount(paneWithRoom(27));
  await showTab(ui, "files");
  expect((await turnRows(ui)).map(([, older]) => older)).toEqual([
    "125 older ›",
    "100 older ›",
    "75 older ›",
    "50 older ›",
    "25 older ›",
    "",
  ]);
  expect(await filesOn(ui)).toHaveLength(25);
  expect(besideTurns(await ui.drawn())).toBe("3 older files not shown");
  await ui.unmount();
});

/** At 44 columns 39 are left for the text: two for the scroll bar, one for the button's bar, the number and its space. */
const QUESTION = {
  question: "Do the pears go into the big bread, or a plate beside it?",
  suggestion: "Beside it, on the blue plate.",
};

test("questions: 12 of three rows give pages of whole questions, from the oldest", async ($, on) => {
  openSession(on);
  keptFromBefore(on, {
    questions: {
      shape: "questions-1",
      value: { items: Array.from({ length: 12 }, (_, index) => ({ number: index + 1, ...QUESTION })), lastNumber: 12 },
    },
  });
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "questions");
  const numbers = async () => {
    const buttons = await ui.findAll({ type: "Button" });
    return buttons.map(({ props }) => String(props.key)).filter((key) => key.startsWith("question:"));
  };
  expect(await numbers()).toEqual([1, 2, 3, 4, 5].map((number) => `question:${number}`));
  expect(await turnRow(ui)).toEqual(["", "7 later ›"]);
  const card = await ui.find({ key: "question:1" });
  expect(card?.text).toBe("1 Do the pears go into the big bread, or\na plate beside it? Beside it, on the blue plate.");
  await ui.press({ key: "page:older" });
  expect(await numbers()).toEqual([6, 7, 8, 9, 10].map((number) => `question:${number}`));
  expect(await turnRow(ui)).toEqual(["‹ earlier", "2 later ›"]);
  await ui.press({ key: "page:older" });
  expect(await numbers()).toEqual(["question:11", "question:12"]);
  await ui.press({ key: "page:newer" });
  expect(await turnRow(ui)).toEqual(["‹ earlier", "2 later ›"]);
  await ui.unmount();
});

test("questions: one taller than the room is cut, with … at the end of its last row", async ($, on) => {
  openSession(on);
  const items = [
    { number: 1, question: "Why is the soup so salty today? ".repeat(4).trim(), suggestion: "Too much salt." },
  ];
  keptFromBefore(on, { questions: { shape: "questions-1", value: { items, lastNumber: 1 } } });
  const ui = await $.ui.mount({ ...PANE, ...paneOf(44, 8), surface: "terminal" });
  await showTab(ui, "questions");
  const cut = drawnElements(await ui.drawn()).find(({ props }) => props?.position === "absolute");
  // Four rows of room, and one of them is kept for the row that turns the page.
  expect([drawnText(cut), cut?.props?.top]).toEqual(["…", 2]);
  await ui.unmount();
});

async function callServers($: Engine, on: On) {
  const clock = openSession(on);
  answerTools(on);
  for (let index = 1; index <= 24; index += 1) {
    await clock.advance(1000);
    const method = index % 2 === 0 ? "-X POST " : "";
    await $.tool.call({ tool: "Bash", command: `curl -s ${method}https://api.example.com/v1/pears/list-${index}` });
  }
}

test("network: its two lists stand over every page, and each opens on its first", async ($, on) => {
  await callServers($, on);
  const ui = await $.ui.mount(PANE);
  await showNetwork(ui, "activity");
  // 20 rows: the heading, 18 calls and the row that turns.
  expect(await turnRow(ui)).toEqual(["", "6 older ›"]);
  expect(pageBox(await ui.drawn())).toEqual([ROOM - 2, ROOM - 3]);
  await ui.press({ key: "page:older" });
  expect(await headings(ui)).toHaveLength(1);
  expect(await ui.find({ key: "net:writes" })).toBeDefined();
  expect(await turnRow(ui)).toEqual(["‹ newer", ""]);
  await ui.press({ key: "net:writes" });
  // The count, a blank row, the heading and 8 writes of two rows.
  expect(await turnRow(ui)).toEqual(["", "4 older ›"]);
  await ui.press({ key: "page:older" });
  await ui.press({ key: "net:activity" });
  expect(await turnRow(ui)).toEqual(["", "6 older ›"]);
  await ui.unmount();
});

test("network: a failed write takes a row for its call and two for a long error", async ($, on) => {
  const clock = openSession(on);
  const text = "The pears could not be sold, because the shop is closed for the whole week. ".repeat(2).trim();
  on("tool.call", () => ({ result: text, text, isError: true }));
  for (let index = 1; index <= 12; index += 1) {
    await clock.advance(1000);
    await $.tool.call({ tool: "Bash", command: `curl -s -X POST https://api.example.com/v1/pears/list-${index}` });
  }
  const ui = await $.ui.mount(PANE);
  await showNetwork(ui, "writes");
  // The count, a blank row and the heading leave 16 of 19 rows: five writes of three.
  expect(await turnRow(ui)).toEqual(["", "7 older ›"]);
  await ui.unmount();
});

test("network: Back from a call leads to the page of the list it was on", async ($, on) => {
  await callServers($, on);
  const ui = await $.ui.mount(PANE);
  await showNetwork(ui, "activity");
  await ui.press({ key: "page:older" });
  await ui.press({ key: "row:GET api.example.com/v1/pears/list-1" });
  await ui.press({ key: "call:back" });
  expect(await turnRow(ui)).toEqual(["‹ newer", ""]);
  await ui.unmount();
});

const REPLY = {
  plugin: "session-panel",
  component: "AssistantMessage",
  requestId: "reply-1",
  surface: "terminal",
  props: { text: "See `plan.md`.", isFirstOfReply: true },
} as const;

test("a file opened from another tab leads back to the first page of Files", async ($, on) => {
  on("ui.open", () => ({ value: { isPlaced: true } }));
  on("fs.read", () => ({ value: "one" }));
  on("fs.stat", () => ({ value: { kind: "file", size: 3, mtimeMs: 1, isLink: false } }));
  on("session.cwd", () => ({ value: "/repo" }));
  on("agent.list", () => ({ value: agentsOf(2, 30) }));
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "agents");
  await ui.press({ key: "page:older" });
  const reply = await $.ui.mount(REPLY);
  await reply.press({ key: "reply:0", link: { href: "file:///repo/plan.md" } });
  await reply.unmount();
  await ui.press({ key: "preview:back" });
  expect(await turnRow(ui)).toEqual(["", "12 older ›"]);
  await ui.unmount();
});

test("after /clear a list starts on its first page", async ($, on) => {
  on("session.end", () => ({ sessionId: "s1" }));
  await touchFiles($, on);
  const ui = await $.ui.mount(PANE);
  await showTab(ui, "files");
  await ui.press({ key: "page:older" });
  await $.session.end({ reason: "clear", sessionId: "s1", resume: { id: "s1" } });
  for (let index = 0; index < 30; index += 1) {
    await $.tool.call({ tool: "Read", file_path: `/repo/page-${index}.md` });
  }
  expect((await turnRow(ui))[0]).toBe("");
  await ui.unmount();
});

test("a session of 1.11.0 keeps its tab and its folds, and its list turns", async ($, on) => {
  keptFromBefore(on, { pane: { shape: "pane-7", value: { tab: "files", folded: ["folder:app/ui"] } } });
  await touchFiles($, on);
  const ui = await $.ui.mount({ ...PANE, ...paneOf(44, 16), surface: "terminal" });
  expect((await headings(ui))[1]).toBe("▸ app/ui  8 · now");
  await ui.press({ key: "page:older" });
  expect((await turnRow(ui))[0]).toBe("‹ newer");
  await ui.unmount();
});
