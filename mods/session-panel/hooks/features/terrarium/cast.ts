import type { SessionState } from "claude-code";

import type { UseKind, UseRecord } from "../../../types";
import type { AgentNode } from "../agents/agent-tree";
import { isActive, isFresh } from "../agents/agent-tree";
import type { Doing, Member, Mood } from "./world/actors";
import { MAIN } from "./world/actors";
import type { Character, Tint } from "./world/art";
import { CHARACTER_NAMES } from "./world/art";
import { hash } from "./world/hash";
import { castLimit } from "./world/world";

type CastSource = {
  status: SessionState | undefined;
  agents: readonly AgentNode[];
  uses: readonly UseRecord[];
  now: number;
};

const MAIN_NAME = "Main conversation";

const AGENT_TINTS: readonly Tint[] = ["blue", "green", "amber"];

const DONE_MS = 20_000;

const NAP_AFTER_MS = 90_000;

const THINKING_AFTER_MS = 8000;

const UNPRINTABLE = /[^\u0020-\u007e\u00a1-\u024f]/g;

const DOING: Readonly<Record<UseKind, Doing>> = {
  file: "file",
  command: "command",
  net: "net",
  mcp: "net",
  agent: "think",
  skill: "think",
};

export function castOf(source: CastSource, columns: number): Member[] {
  const shown = source.agents
    .filter((node) => isAround(node, source.now))
    .sort(activeThenNewest)
    .slice(0, castLimit(columns) - 1);
  const order = [...source.agents].sort(oldestFirst).map((node) => node.id);
  return [mainMember(source), ...shown.map((node) => member(node, source, order.indexOf(node.id)))];
}

function mainMember(source: CastSource): Member {
  return {
    id: MAIN,
    name: MAIN_NAME,
    character: "walker",
    tint: "terracotta",
    mood: mainMood(source),
    doing: doingOf(source, ""),
  };
}

function mainMood(source: CastSource): Mood {
  const { status } = source;
  if (status?.status === "waiting") {
    return status.waitingFor === "input needed" ? "ask" : "wait";
  }
  if (status?.status === "busy") {
    return "work";
  }
  const last = Math.max(0, ...source.uses.map((use) => use.endedAt));
  return last > 0 && source.now - last > NAP_AFTER_MS ? "sleep" : "idle";
}

function member(node: AgentNode, source: CastSource, index: number): Member {
  return {
    id: node.id,
    name: node.title.replace(UNPRINTABLE, "?"),
    character: characterOf(node.id),
    tint: AGENT_TINTS[index % AGENT_TINTS.length] ?? "blue",
    mood: agentMood(node, source.now),
    doing: doingOf(source, node.id),
  };
}

function agentMood(node: AgentNode, now: number): Mood {
  switch (node.state) {
    case "working":
      return "work";
    case "waiting":
      return "wait";
    case "failed":
      return "fail";
    case "done":
      return now - node.endedAt < DONE_MS ? "done" : "idle";
    case "idle":
    case "stopped":
      return "idle";
    default: {
      const _exhaustive: never = node.state;
      return "idle";
    }
  }
}

function isAround(node: AgentNode, now: number): boolean {
  return isActive(node.state) || isFresh(node, now);
}

function activeThenNewest(a: AgentNode, b: AgentNode): number {
  const order = Number(isActive(b.state)) - Number(isActive(a.state));
  return order || b.startedAt - a.startedAt;
}

function oldestFirst(a: AgentNode, b: AgentNode): number {
  return a.startedAt - b.startedAt || a.id.localeCompare(b.id);
}

function doingOf(source: CastSource, agent: string): Doing {
  const own = source.uses.filter((use) => use.agent === agent);
  const running = own.find((use) => use.outcome === "running");
  if (running !== undefined) {
    return DOING[running.kind];
  }
  const last = own[own.length - 1];
  if (last === undefined || source.now - last.endedAt > THINKING_AFTER_MS) {
    return "think";
  }
  return DOING[last.kind];
}

function characterOf(id: string): Character {
  return CHARACTER_NAMES[hash(id) % CHARACTER_NAMES.length] ?? "walker";
}
