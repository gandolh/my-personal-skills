import type { AgentInfo, AgentSpawnInput, On, ToolCallResult } from "claude-code";
import type { Engine } from "claude-code/testing";
import { test } from "claude-code/testing";

export const SURFACES = ["terminal", "vscode", "desktop", "mobile"] as const;

export type Surface = (typeof SURFACES)[number];

/** The parts of a mounted drawing that the helpers use. */
export type Drawn = {
  press: (target: { key: string }) => Promise<unknown>;
  find: (query: { type: string; text: RegExp }) => Promise<{ text: string } | undefined>;
};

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

export async function showTab(ui: Drawn, tab: string) {
  await ui.press({ key: `tab:${tab}` });
}

export async function showNetwork(ui: Drawn, view: string) {
  await showTab(ui, "network");
  await ui.press({ key: `net:${view}` });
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

function resultOf({ text, isError }: Answer = { text: "ok" }): ToolCallResult {
  return isError === true ? { result: text, text, isError } : { result: text, text };
}

export function toolKey(e: { tool: unknown }): string {
  return "command" in e && typeof e.command === "string" ? e.command : String(e.tool);
}
