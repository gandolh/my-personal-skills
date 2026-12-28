import type { EngineInterface, On, UiKeyInput } from "claude-code";
import { expect, mock, test } from "claude-code/testing";
import type { Engine } from "claude-code/testing";

import { SURFACES, drawnElements, drawnText, keptFromBefore, paneOf, showTab, tabRow } from "../../tests/support";
import type { Drawn, DrawnElement } from "../../tests/support";
import type { PaneState } from "../../types";
import { Choice, makeKit } from "../ui/components";
import { registerPane } from "./pane.controller";
import { keepShownTabs } from "./pane.service";
import { drawTabRow } from "./tab-row.view";

const PANE = paneOf(44, 28);

const QUESTIONS_TOOL = "mcp__session-panel__open_questions";

const NOTES_TOOL = "mcp__session-panel__notes";

const STRIP = { in: "tabs" } as const;

type Press = { x: number; y?: number; type?: "down" | "move" | "up"; button?: "left" | "right" };

type KeyHook = ($: EngineInterface, e: UiKeyInput, next: (e: UiKeyInput) => Promise<object>) => Promise<object>;

async function openPane($: Engine, bodyColumns = 44) {
  const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns }, surface: "terminal" });
  const press = ({ x, y = 0, type = "down", button = "left" }: Press) => ui.pointer({ type, x, y, button, ...STRIP });
  return { ui, press };
}

async function ask($: Engine, count: number) {
  const questions = Array.from({ length: count }, (_, index) => ({ question: `Bake loaf ${index + 1}?` }));
  await $.tool.call({ tool: QUESTIONS_TOOL, questions } as never);
}

/** Puts up to nine notes on the list, three with a call. */
async function note($: Engine, count: number) {
  for (let left = count; left > 0; left -= 3) {
    const add = Array.from({ length: Math.min(3, left) }, () => ({ kind: "remember", note: "to feed the starter" }));
    await $.tool.call({ tool: NOTES_TOOL, add } as never);
  }
}

test("tabs: in the terminal the row is one line, with the count in its label and the chosen one filled", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await ask($, 12);
  await note($, 9);
  for (const [columns, row] of [
    [60, " Agents  Files  Network  ✿  Questions 12  ✎ 9 "],
    [46, " Agents  Files  Network  ✿  Questions 12  ✎ 9 "],
    [44, "Agents Files Network ✿ Questions 12 ✎ 9     "],
    // 39 wide, and one column that is free.
    [40, "Agents Files Network ✿ Questions 12 ✎ 9 "],
    [39, "Agents Files Network Questions 12 ✎ 9  "],
    [37, "Agents Files Network Questions 12 ✎ 9"],
    [33, "Agents Files Network Questions 12"],
    [20, "Agents Files Network"],
  ] as const) {
    const { ui } = await openPane($, columns);
    const strip = await ui.drawn(STRIP);
    expect(drawnText(strip)).toBe(row);
    const texts = drawnElements(strip).filter(({ type }) => type === "Text");
    expect(texts[0]?.props).toMatchObject({ color: "text", backgroundColor: "subtle", bold: true });
    const others = texts.slice(1).filter((text) => /[A-Z✿✎]/.test(drawnText(text)));
    expect(others.map(({ props }) => [props?.["dimColor"], props?.["backgroundColor"]])).toEqual(
      others.map(() => [true, undefined]),
    );
    await ui.unmount();
  }
});

test("tabs: a count on Questions has the warning colour, and the one on Notes is dim", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  await ask($, 12);
  await note($, 9);
  const { ui } = await openPane($, 40);
  const looks = async () => {
    const texts = await ui.findAll({ type: "Text", ...STRIP });
    return [" 12", " 9"].map((count) => texts.find(({ text }) => text === count)?.props);
  };
  const [questions, notes] = await looks();
  expect(questions).toMatchObject({ color: "warning", bold: true });
  expect([notes?.dimColor, notes?.color, notes?.bold]).toEqual([true, undefined, undefined]);
  // On its own tab the count stands on the filled ground, and stays dim.
  await showTab(ui, "notes");
  const [, chosen] = await looks();
  expect(chosen).toMatchObject({ dimColor: true, backgroundColor: "subtle" });
  expect(chosen?.color).toBeUndefined();
  await ui.unmount();
  for (const surface of ["vscode", "desktop", "mobile"] as const) {
    const other = await $.ui.mount({ ...PANE, surface });
    const texts = await other.findAll({ type: "Text" });
    const [asked, noted] = [" 12", " 9"].map((count) => texts.find(({ text }) => text === count)?.props);
    expect(asked).toMatchObject({ color: "yellow", bold: true });
    expect([noted?.dimColor, noted?.color, noted?.bold]).toEqual([true, undefined, undefined]);
    await other.unmount();
  }
});

test("tabs: at 40 columns the row's last column chooses Notes, and at 60 a press past the last label nothing", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const chosenAt = async (columns: number, at: Press) => {
    const { ui, press } = await openPane($, columns);
    await showTab(ui, "files");
    await press(at);
    const { chosen } = await tabRow(ui);
    await ui.unmount();
    return chosen;
  };
  // Without a count, and with one: on the labels' row and on the blank one.
  expect(await chosenAt(40, { x: 39 })).toBe("✎");
  expect(await chosenAt(40, { x: 39, y: 1 })).toBe("✎");
  expect(await chosenAt(40, { x: 32 })).toBe("Questions");
  await note($, 1);
  expect(await chosenAt(40, { x: 39 })).toBe("✎ 1");
  expect(await chosenAt(40, { x: 39, y: 1 })).toBe("✎ 1");
  expect(await chosenAt(60, { x: 42 })).toBe("✎ 1");
  expect(await chosenAt(60, { x: 43 })).toBe("Files");
  expect(await chosenAt(60, { x: 59, y: 1 })).toBe("Files");
});

test("tabs: a press counts when the button goes down, on every part of a label and on the blank row under it", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const { ui, press } = await openPane($);
  const shown = async (at: Press) => {
    await press(at);
    return (await tabRow(ui)).chosen;
  };
  expect(await shown({ x: 8 })).toBe("Files");
  expect(await shown({ x: 7 })).toBe("Agents");
  expect(await shown({ x: 14 })).toBe("Files");
  expect(await shown({ x: 15 })).toBe("Network");
  expect(await shown({ x: 23 })).toBe("Network");
  expect(await shown({ x: 24 })).toBe("✿");
  expect(await shown({ x: 26, y: 1 })).toBe("✿");
  expect(await shown({ x: 27 })).toBe("Questions");
  expect(await shown({ x: 37, y: 1 })).toBe("Questions");
  expect(await shown({ x: 38 })).toBe("✎");
  expect(await shown({ x: 40, y: 1 })).toBe("✎");
  expect(await shown({ x: 0, y: 1 })).toBe("Agents");
  // Past the last label, and what is not a press with the left button.
  expect(await shown({ x: 41 })).toBe("Agents");
  expect(await shown({ x: 10, type: "move" })).toBe("Agents");
  expect(await shown({ x: 10, type: "up" })).toBe("Agents");
  expect(await shown({ x: 10, button: "right" })).toBe("Agents");
  await ui.unmount();
});

test("tabs: the row under the labels is the only blank one above a tab's content", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  const { ui } = await openPane($);
  expect((await ui.find({ type: "Client", key: "tabs" }))?.props).toMatchObject({ width: 44, height: 2 });
  const [frame] = drawnElements(await ui.drawn());
  expect([frame?.props?.["flexDirection"], frame?.props?.["gap"]]).toEqual(["column", undefined]);
  await ui.unmount();
});

/** The test kit can't press a key in a pane, so the hook is called by hand, with an engine that only keeps state. */
function keyboard(names: readonly string[]) {
  const hooks: KeyHook[] = [];
  const collect = (event: string, _matcher: unknown, hook: KeyHook) => {
    if (event === "ui.key") {
      hooks.push(hook);
    }
  };
  registerPane(collect as unknown as On);
  keepShownTabs(names);
  const chosen: string[] = [];
  const passed: string[] = [];
  const state = {
    get: () => Promise.resolve({ value: undefined, version: 0 }),
    set: (_ref: unknown, kept: { value: PaneState }) => {
      chosen.push(kept.value.tab);
      return Promise.resolve({ isSet: true, version: 1 });
    },
  };
  const type = (key: string, more: { ctrl?: true } = {}) =>
    hooks[0]!(
      { state } as unknown as EngineInterface,
      { component: "Pane", requestId: "session-panel", key, ...more },
      (e) => {
        passed.push(e.key);
        return Promise.resolve({});
      },
    );
  return { type, chosen, passed };
}

test("tabs: a digit chooses the tab at its place, and a digit with no tab goes on", async () => {
  const { type, chosen, passed } = keyboard(["agents", "files", "network", "questions"]);
  await type("3");
  await type("1");
  await type("4");
  expect(chosen).toEqual(["network", "agents", "questions"]);
  expect(passed).toEqual([]);
  await type("5");
  await type("2", { ctrl: true });
  expect(passed).toEqual(["5", "2"]);
  expect(chosen).toHaveLength(3);
});

test("tabs: a press on one does not start the scene's clock while the scene does not show", async ($, on) => {
  const waits: number[] = [];
  on("clock.now", () => ({ value: 1_000_000 }));
  on("clock.after", (_$, e) => {
    waits.push(e.ms);
    return new Promise(() => undefined);
  });
  on("ui.blit", () => ({ value: {} }));
  const { ui, press } = await openPane($);
  expect(waits).toEqual([]);
  await showTab(ui, "terrarium");
  expect(waits.length).toBeGreaterThan(0);
  await showTab(ui, "files");
  expect(await ui.find({ key: "scene-over" })).toBeUndefined();
  waits.length = 0;
  await press({ x: 10 });
  expect(waits).toEqual([]);
  await ui.unmount();
});

test("tabs: a session that had 1.8.0 on Network comes up on Network", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  keptFromBefore(on, { pane: { shape: "pane-7", value: { tab: "network", folded: ["mcp:open"] } } });
  const { ui, press } = await openPane($);
  expect(await tabRow(ui)).toEqual({
    labels: ["Agents", "Files", "Network", "✿", "Questions", "✎"],
    chosen: "Network",
  });
  await press({ x: 1 });
  expect((await tabRow(ui)).chosen).toBe("Agents");
  await ui.unmount();
});

test("tabs: on the other surfaces they are buttons with a digit each, as before", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  for (const surface of SURFACES.filter((name) => name !== "terminal")) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const buttons = (await ui.findAll({ type: "Button" })).filter(({ props }) => /^tab:/.test(String(props.key)));
    expect(buttons.map(({ props }) => [props.key, props.hotkey, props.dimColor])).toEqual([
      ["tab:agents", "1", false],
      ["tab:files", "2", true],
      ["tab:network", "3", true],
      ["tab:questions", "4", true],
      ["tab:notes", "5", true],
    ]);
    expect(await ui.find({ type: "Client" })).toBeUndefined();
    await ui.unmount();
  }
});

test("tabs: on the other surfaces the row wraps, and Questions and Notes go to the next line together", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  for (const surface of SURFACES.filter((name) => name !== "terminal")) {
    const ui = await $.ui.mount({ ...PANE, surface });
    const rowsOf = async (name: string) =>
      (await buttonRows(ui)).filter((row) => row.some((key) => key.startsWith(`${name}:`)));
    expect(await rowsOf("tab")).toEqual([
      ["wrap", "tab:agents", "tab:files", "tab:network"],
      ["nowrap", "tab:questions", "tab:notes"],
    ]);
    await showTab(ui, "network");
    expect(await rowsOf("net")).toEqual([["wrap", "net:activity", "net:writes"]]);
    await ui.unmount();
  }
});

test("tabs: a row that is to keep five buttons together and has four keeps all four on one line", async ($, on) => {
  on("ui.render", { component: "Pane", requestId: "plain" }, (engine, e) =>
    Choice(makeKit(engine, e), {
      name: "loaf",
      value: "rye",
      options: ["rye", "oat", "malt", "corn"].map((value) => ({ value, label: value, hotkey: value.charAt(0) })),
      lastTogether: 5,
      onSelect: () => Promise.resolve(),
    }),
  );
  const ui = await $.ui.mount({ ...PANE, requestId: "plain", surface: "vscode" });
  expect(await buttonRows(ui)).toEqual([["nowrap", "loaf:rye", "loaf:oat", "loaf:malt", "loaf:corn"]]);
  await ui.unmount();
});

/** Each box that holds buttons itself: whether it wraps, and the keys of those buttons. */
async function buttonRows(ui: Drawn): Promise<string[][]> {
  return drawnElements(await ui.drawn())
    .map((box) => [box, (box.children ?? []).filter(isButton)] as const)
    .filter(([, buttons]) => buttons.length > 0)
    .map(([box, buttons]) => [String(box.props?.["flexWrap"]), ...buttons.map(({ props }) => String(props?.["key"]))]);
}

function isButton(child: unknown): child is DrawnElement {
  return (child as DrawnElement | null)?.type === "Button";
}

test("tabs: a terminal that runs no program in the pane gets buttons on one line, with no digit", async ($, on) => {
  mock.clock(on, { now: 1_000_000 });
  on("ui.render", { component: "Pane", requestId: "plain" }, (engine, e) => {
    const { Box, Button, Text } = engine.ui.resolve(e);
    const kit = {
      els: { Box, Button, Text },
      isTerminal: true,
      isPhone: false,
      columns: 28,
      bodyColumns: 30,
      bodyRows: 28,
    };
    const view = { kit, requestId: "plain", now: 0, tab: "files", folded: [], viewedAgent: "" };
    return drawTabRow(engine, view as never, [
      { name: "agents", label: "Agents", badge: 0 },
      { name: "files", label: "Files", badge: 0 },
      { name: "network", label: "Network", badge: 0 },
      { name: "questions", label: "Questions", badge: 3 },
    ]);
  });
  const ui = await $.ui.mount({ ...PANE, requestId: "plain", surface: "terminal" });
  const row = drawnElements(await ui.drawn());
  const boxes = row.filter(({ type, props }) => type === "Box" && props?.["height"] === 1);
  expect(boxes.map(({ props }) => [props?.["width"], props?.["flexShrink"]])).toEqual([
    [7, 0],
    [6, 0],
    [8, 0],
    [9, 0],
  ]);
  const buttons = row.filter(({ type }) => type === "Button");
  expect(buttons.map((button) => drawnText(button))).toEqual(["Agents ", "Files ", "Network ", "Questions"]);
  expect(buttons.map(({ props }) => props?.["hotkey"])).toEqual([undefined, undefined, undefined, undefined]);
  await ui.unmount();
});
