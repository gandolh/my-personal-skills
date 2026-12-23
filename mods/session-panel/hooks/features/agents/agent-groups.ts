import type { SessionState } from "claude-code";

import type { Kit, Tone } from "../../ui/components";
import { writeTone } from "../../ui/components";
import type { AgentNode, AgentState } from "./agent-tree";
import { flatten } from "./agent-tree";

export type GroupName = "needs" | "working" | "failed" | "done" | "idle";

export type GroupRow = {
  node: AgentNode;
  depth: number;
  /** The agent that started it, when it is not the row above. */
  startedBy: string;
};

export type AgentGroup = {
  name: GroupName;
  hasMain: boolean;
  rows: readonly GroupRow[];
};

/** `tab` holds what it waits for; without one its own page does. */
export type MainState = { group: GroupName; line: string; tab?: "questions" };

type GroupLook = { title: string; tone: Tone; mark: string };

const GROUP_ORDER: readonly GroupName[] = ["needs", "working", "failed", "done", "idle"];

const LOOKS: Readonly<Record<GroupName, GroupLook>> = {
  needs: { title: "Needs you", tone: "warning", mark: "●" },
  working: { title: "Working", tone: "claude", mark: "●" },
  failed: { title: "Failed", tone: "error", mark: "✗" },
  done: { title: "Done", tone: "success", mark: "✓" },
  idle: { title: "Idle", tone: "subtle", mark: "○" },
};

const GROUP_OF: Readonly<Record<AgentState, GroupName>> = {
  working: "working",
  waiting: "working",
  failed: "failed",
  done: "done",
  idle: "idle",
  stopped: "idle",
};

const WAITS: Readonly<Record<string, string>> = {
  "permission prompt": "Asks for your permission",
  "input needed": "Asks you a question",
  "dialog open": "A dialog is open",
  "goal proposal": "Proposes a goal",
  "sandbox request": "Asks to leave the sandbox",
  "worker request": "An agent asks for your permission",
};

const MAX_DEPTH = 3;

export function groupLook(kit: Kit, name: GroupName): GroupLook {
  if (name === "needs") {
    return { ...LOOKS.needs, tone: writeTone(kit) };
  }
  return LOOKS[name];
}

export function groupOf(state: AgentState): GroupName {
  return GROUP_OF[state];
}

export function mainState(status: SessionState | undefined, questions: number): MainState {
  if (status?.status === "waiting") {
    const line = WAITS[status.waitingFor ?? ""] ?? "Waits for you";
    return { group: "needs", line };
  }
  if (status?.status === "busy") {
    return { group: "working", line: "" };
  }
  if (questions > 0) {
    const line = questions === 1 ? "1 open question" : `${questions} open questions`;
    return { group: "needs", line, tab: "questions" };
  }
  return { group: "idle", line: "" };
}

export function agentGroups(roots: readonly AgentNode[], main: GroupName | null): AgentGroup[] {
  const all = flatten(roots);
  return GROUP_ORDER.map((name) => {
    const members = all.filter((node) => groupOf(node.state) === name);
    const ids = new Set(members.map((node) => node.id));
    const tops = members.filter((node) => !ids.has(node.parentId)).sort(name === "working" ? newestStart : newestEnd);
    return {
      name,
      hasMain: name === main,
      rows: tops.flatMap((node) => nested(node, name, 0, starterOf(all, node))),
    };
  }).filter((group) => group.hasMain || group.rows.length > 0);
}

/** The name of the agent that started this one, when that one stands in another group; empty otherwise. */
export function starterOf(all: readonly AgentNode[], node: AgentNode): string {
  const parent = all.find(({ id }) => id === node.parentId);
  return parent === undefined || groupOf(parent.state) === groupOf(node.state) ? "" : parent.title;
}

export function rowCount(group: AgentGroup): number {
  return group.rows.length + Number(group.hasMain);
}

function nested(node: AgentNode, name: GroupName, depth: number, startedBy: string): GroupRow[] {
  const children = node.children.filter((child) => groupOf(child.state) === name);
  return [
    { node, depth: Math.min(depth, MAX_DEPTH), startedBy },
    ...children.flatMap((child) => nested(child, name, depth + 1, "")),
  ];
}

function newestStart(a: AgentNode, b: AgentNode): number {
  return b.startedAt - a.startedAt;
}

function newestEnd(a: AgentNode, b: AgentNode): number {
  return b.endedAt - a.endedAt || newestStart(a, b);
}
