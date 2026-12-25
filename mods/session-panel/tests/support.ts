import type { AgentInfo, AgentSpawnInput, On, ToolCallResult } from "claude-code";
import type { Engine } from "claude-code/testing";
import { test } from "claude-code/testing";

export const SURFACES = ["terminal", "vscode", "desktop", "mobile"] as const;

export type Surface = (typeof SURFACES)[number];

/** The parts of a mounted drawing that the helpers use. Only a terminal's has `post`. */
export type Drawn = {
  surface: string;
  press: (target: { key: string }) => Promise<unknown>;
  post?: (data: { tab: string }, scope: { in: string }) => Promise<void>;
  find: (query: { type: string; text: RegExp }) => Promise<{ text: string } | undefined>;
  findAll: (query: { type: string; in?: string }) => Promise<{ text: string; props: Record<string, unknown> }[]>;
};

/** One element of a drawn tree. */
export type DrawnElement = { type?: string; props?: Record<string, unknown>; children?: unknown[] };

export type Answer = { text: string; isError?: boolean };

/** The session pane as a surface asks for it, at a size in characters. */
export function paneOf(bodyColumns: number, bodyRows: number) {
  return {
    plugin: "session-panel",
    component: "Pane",
    requestId: "session-panel",
    props: {
      title: "Session",
      isFocused: false,
      bodyColumns,
      placement: "dock",
      scroll: { offset: 0, bodyRows },
      view: {},
    },
  } as const;
}

/** One test for each surface. */
export function eachSurface(name: string, body: (engine: Engine, on: On, surface: Surface) => Promise<void>) {
  for (const surface of SURFACES) {
    test(`${name}, on ${surface}`, ($, on) => body($, on, surface));
  }
}

/** Goes to a tab: by what the row of tabs says after a press in the terminal, by its button elsewhere. */
export async function showTab(ui: Drawn, tab: string) {
  if (ui.surface === "terminal") {
    await ui.post?.({ tab }, { in: "tabs" });
    return;
  }
  await ui.press({ key: `tab:${tab}` });
}

/** What the row of tabs reads, label by label, and which of them is the chosen one. */
export async function tabRow(ui: Drawn): Promise<{ labels: string[]; chosen: string }> {
  if (ui.surface !== "terminal") {
    const buttons = (await ui.findAll({ type: "Button" })).filter(({ props }) => String(props.key).startsWith("tab:"));
    const chosen = buttons.find(({ props }) => props.dimColor === false);
    return { labels: buttons.map(({ text }) => text), chosen: chosen?.text ?? "" };
  }
  const texts = await ui.findAll({ type: "Text", in: "tabs" });
  const filled = texts.filter(({ props }) => props.backgroundColor === "subtle");
  return {
    labels: labelsOf(texts.map(({ text }) => text)),
    chosen: filled
      .map(({ text }) => text)
      .join("")
      .trim(),
  };
}

/** The labels of the terminal's row, each with its count. A count and a label's spaces are texts of their own. */
function labelsOf(texts: readonly string[]): string[] {
  const labels: string[] = [];
  for (const text of texts.filter((part) => part.trim() !== "")) {
    if (/^ \d+$/.test(text)) {
      labels.push(`${labels.pop() ?? ""}${text}`);
    } else {
      labels.push(text.trim());
    }
  }
  return labels;
}

export async function showNetwork(ui: Drawn, view: string) {
  await showTab(ui, "network");
  await ui.press({ key: `net:${view}` });
}

/** Opens the page of a call from the list of Activity. */
export async function openCall(ui: Drawn, endpoint: string) {
  await showNetwork(ui, "activity");
  await ui.press({ key: `row:${endpoint}` });
}

/** Answers every tool call: by its command, or by its tool's name, and with "ok" otherwise. */
export function answerTools(on: On, answers: Readonly<Record<string, Answer>> = {}) {
  on("tool.call", (_$, e) => resultOf(answers[toolKey(e)]));
}

/** Answers the calls of one command, or one tool, each with the next text on its list. */
export function answerInTurn(on: On, answers: Readonly<Record<string, string[]>>) {
  on("tool.call", (_$, e) => resultOf({ text: answers[toolKey(e)]?.shift() ?? "ok" }));
}

/** Everything the mod writes to the session's state from now on. */
export function stateWrites(on: On): string[] {
  const written: string[] = [];
  on("state.set", (_$, e, next) => {
    written.push(JSON.stringify(e));
    return next(e);
  });
  return written;
}

/** Puts values of an older version into the session's state: each is there until the mod writes its own. */
export function keptFromBefore(on: On, values: Readonly<Record<string, unknown>>) {
  const kept = new Map(Object.entries(values));
  on("state.get", { plugin: "session-panel" }, async (_$, e, next) => {
    const result = await next(e);
    if (result.value === undefined || !kept.has(e.key)) {
      return result;
    }
    return { value: { value: kept.get(e.key), version: result.value.version } };
  });
  on("state.set", { plugin: "session-panel" }, (_$, e, next) => {
    kept.delete(e.key);
    return next(e);
  });
}

/** An agent as Claude Code lists it. */
export function listedAgent(fields: Partial<AgentInfo> & { id: string }): AgentInfo {
  return {
    type: "general-purpose",
    description: "",
    status: "running",
    kind: "local_agent",
    taskStatus: "running",
    label: "",
    startTime: 0,
    cwd: "/repo",
    tokenCount: 0,
    tokenSamples: [],
    hasRow: true,
    ...fields,
  };
}

export function spawnInput(
  fields: Pick<AgentSpawnInput, "prompt" | "description" | "subagentType"> & Partial<AgentSpawnInput>,
): AgentSpawnInput {
  return {
    tool_use_id: "",
    provider: { plugin: "engine", tier: "core" },
    parentModel: "claude-opus-5-5",
    background: false,
    fork: false,
    ...fields,
  };
}

/** Every element of a drawn tree, the outer ones first. */
export function drawnElements(tree: unknown): DrawnElement[] {
  if (Array.isArray(tree)) {
    return tree.flatMap(drawnElements);
  }
  if (typeof tree !== "object" || tree === null) {
    return [];
  }
  const element: DrawnElement = tree;
  return [element, ...drawnElements(element.children ?? [])];
}

/** What a drawn tree reads, with nothing between its texts. */
export function drawnText(tree: unknown): string {
  if (typeof tree === "string") {
    return tree;
  }
  if (Array.isArray(tree)) {
    return tree.map(drawnText).join("");
  }
  if (typeof tree !== "object" || tree === null) {
    return "";
  }
  const element: DrawnElement = tree;
  return drawnText(element.children ?? []);
}

function resultOf({ text, isError }: Answer = { text: "ok" }): ToolCallResult {
  return isError === true ? { result: text, text, isError } : { result: text, text };
}

export function toolKey(e: { tool: unknown }): string {
  return "command" in e && typeof e.command === "string" ? e.command : String(e.tool);
}

/** Where the text of each numbered row starts, and whether its number stands at the right of its column. */
export function numberedRows(tree: unknown): { number: string; textAt: number; isAtRight: boolean }[] {
  return drawnElements(tree).flatMap(({ children }) => {
    const [first, second] = (children ?? []) as DrawnElement[];
    const number = first?.type === "Box" ? drawnText(first) : "";
    if (!/^\d+$/.test(number) || second?.props?.["flexDirection"] !== "column") {
      return [];
    }
    const width = Number(first?.props?.["width"] ?? number.length);
    return [{ number, textAt: width + 1, isAtRight: width === number.length || isPushedRight(first) }];
  });
}

function isPushedRight(box: DrawnElement | undefined): boolean {
  return box?.props?.["justifyContent"] === "flex-end";
}
