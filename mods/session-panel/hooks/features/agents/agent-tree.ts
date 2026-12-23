import type { AgentInfo } from "claude-code";

import type { AgentRun } from "../../../types";
import type { Tone } from "../../ui/components";
import { heldReading } from "../fill/fill-share";
import { duration, modelName } from "./agent-texts";
import type { Runs } from "./agents.repository";

export type AgentState = "working" | "waiting" | "idle" | "done" | "failed" | "stopped";

export type AgentNode = {
  id: string;
  run: AgentRun | null;
  isListed: boolean;
  title: string;
  type: string;
  model: string;
  state: AgentState;
  startedAt: number;
  endedAt: number;
  tokens: number;
  /** What it holds now, without a doubled count; 0 before its first reading or once it left the list. */
  held: number;
  /** The context window of its model; absent when the list does not say. */
  window: number | undefined;
  activity: string;
  parentId: string;
  children: AgentNode[];
};

const FRESH_MS = 3 * 60_000;

const STATE_WORDS: Record<AgentState, string> = {
  working: "Working",
  waiting: "Waiting",
  idle: "Idle",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
};

export function agentTree(runs: Runs, live: readonly AgentInfo[]): AgentNode[] {
  const nodes = new Map<string, AgentNode>();
  for (const info of live) {
    nodes.set(info.id, nodeOf(runs[info.id] ?? null, info));
  }
  for (const run of Object.values(runs)) {
    if (!nodes.has(run.id)) {
      nodes.set(run.id, nodeOf(run, null));
    }
  }
  const roots: AgentNode[] = [];
  for (const node of [...nodes.values()].sort(newestFirst)) {
    const parent = nodes.get(node.parentId);
    if (parent === undefined || parent === node) {
      roots.push(node);
      continue;
    }
    parent.children.push(node);
  }
  return activeFirst(roots);
}

export function isActive(state: AgentState): boolean {
  return state === "working" || state === "waiting";
}

export function flatten(nodes: readonly AgentNode[]): AgentNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

export function stateWord(state: AgentState): string {
  return STATE_WORDS[state];
}

export function stateTone(state: AgentState): Tone {
  if (isActive(state)) {
    return "claude";
  }
  if (state === "failed") {
    return "error";
  }
  return "subtle";
}

export function stateMark(state: AgentState): string {
  if (isActive(state)) {
    return "●";
  }
  if (state === "failed") {
    return "✗";
  }
  return "○";
}

function isEnded(state: AgentState): boolean {
  return state === "done" || state === "failed" || state === "stopped";
}

export function nodeDuration(node: AgentNode, now: number): string {
  if (node.endedAt === 0 && isEnded(node.state)) {
    return "";
  }
  return spanText(node.startedAt, node.endedAt, now);
}

export function isFresh(node: AgentNode, now: number): boolean {
  return node.endedAt > 0 && now - node.endedAt < FRESH_MS;
}

function spanText(startedAt: number, endedAt: number, now: number): string {
  if (startedAt === 0) {
    return "";
  }
  if (endedAt > 0) {
    return duration(endedAt - startedAt);
  }
  return duration(now - startedAt);
}

function nodeOf(run: AgentRun | null, info: AgentInfo | null): AgentNode {
  const title = firstText([run?.description, info?.description, run?.type]);
  const state = stateOf(run, info);
  return {
    id: run?.id ?? info?.id ?? "",
    run,
    isListed: info !== null,
    title,
    type: firstText([run?.type, info?.type]),
    model: modelName(firstText([info?.model, run?.model])),
    state,
    startedAt: firstNumber([run?.startedAt, info?.startTime]),
    endedAt: run?.endedAt ?? 0,
    tokens: tokensOf(run, info),
    held: heldOf(info),
    window: info?.contextWindowSize,
    activity: activityOf(state, info, title),
    parentId: firstText([run?.parentId, info?.parentId]),
    children: [],
  };
}

function stateOf(run: AgentRun | null, info: AgentInfo | null): AgentState {
  if (info !== null) {
    return listedState(info);
  }
  if (run === null || run.outcome === "running") {
    return "working";
  }
  if (run.outcome === "completed") {
    return "done";
  }
  return run.outcome;
}

function listedState(info: AgentInfo): AgentState {
  switch (info.status) {
    case "running":
      return "working";
    case "pending":
    case "waiting":
      return "waiting";
    case "idle":
      return "idle";
    case "completed":
      return "done";
    case "failed":
      return "failed";
    case "killed":
      return "stopped";
    default: {
      const _exhaustive: never = info.status;
      return "working";
    }
  }
}

function tokensOf(run: AgentRun | null, info: AgentInfo | null): number {
  if (info !== null && info.tokenCount > 0) {
    return info.tokenCount;
  }
  return run?.tokens ?? 0;
}

function heldOf(info: AgentInfo | null): number {
  return info === null ? 0 : heldReading([...info.tokenSamples, info.tokenCount]);
}

function activityOf(state: AgentState, info: AgentInfo | null, title: string): string {
  if (state !== "working" || info === null) {
    return "";
  }
  const line = info.label.split("\n")[0]?.trim() ?? "";
  if (line === title) {
    return "";
  }
  return line;
}

function firstText(texts: readonly (string | undefined)[]): string {
  return texts.find((text) => text !== undefined && text !== "") ?? "";
}

function firstNumber(values: readonly (number | undefined)[]): number {
  return values.find((value) => value !== undefined && value > 0) ?? 0;
}

function newestFirst(a: AgentNode, b: AgentNode): number {
  return b.startedAt - a.startedAt;
}

function activeFirst(nodes: readonly AgentNode[]): AgentNode[] {
  const sorted = nodes.map((node) => ({
    ...node,
    children: activeFirst(node.children),
  }));
  return [...sorted.filter(hasActive), ...sorted.filter((node) => !hasActive(node))];
}

function hasActive(node: AgentNode): boolean {
  return isActive(node.state) || node.children.some(hasActive);
}
