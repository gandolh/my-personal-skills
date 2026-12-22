import type { EngineInterface } from "claude-code";

import type { AgentRun } from "../../../types";
import { readAgentLabels, readCalls, readUses } from "../capture/capture.service";
import { readRuns } from "./agents.repository";

/** What the rows call each agent: its type, numbered when two agents share it. */
export type AgentNames = {
  byId: ReadonlyMap<string, string>;
  /** False while only the main conversation made calls, so a row needs no name. */
  hasMany: boolean;
};

type Seen = { agent: string; startedAt: number };

const SHORT_ID = 8;

export async function loadAgentNames($: EngineInterface): Promise<AgentNames> {
  const runs = await readRuns($);
  const labels = await readAgentLabels($);
  const seen: readonly Seen[] = [
    ...(await readCalls($)),
    ...(await readUses($)),
    ...Object.values(runs).map(({ id, startedAt }) => ({ agent: id, startedAt })),
  ];
  const ids = oldestFirst(seen);
  const named = ids
    .filter((id) => id !== "")
    .map((id) => ({ id, name: typeName(runs[id], labels[id] ?? shortId(id)) }));
  return { byId: numbered(named), hasMany: ids.length > 1 };
}

export function agentName(names: AgentNames, id: string): string {
  return names.byId.get(id) ?? shortId(id);
}

/** The agent's name for a row of calls; empty for the main conversation. */
export function agentTag(names: AgentNames, id: string): string {
  return names.hasMany && id !== "" ? agentName(names, id) : "";
}

function oldestFirst(seen: readonly Seen[]): string[] {
  const firstAt = new Map<string, number>();
  for (const { agent, startedAt } of seen) {
    firstAt.set(agent, Math.min(startedAt, firstAt.get(agent) ?? startedAt));
  }
  return [...firstAt].sort((a, b) => a[1] - b[1]).map(([id]) => id);
}

function numbered(named: readonly { id: string; name: string }[]): ReadonlyMap<string, string> {
  const counts = new Map<string, number>();
  return new Map(
    named.map(({ id, name }) => {
      const at = (counts.get(name) ?? 0) + 1;
      counts.set(name, at);
      const isShared = named.some((other) => other.name === name && other.id !== id);
      return [id, isShared ? `${name} ${at}` : name];
    }),
  );
}

function typeName(run: AgentRun | undefined, label: string): string {
  const type = run?.type || label;
  return type === "general-purpose" ? "general" : type.slice(type.lastIndexOf(":") + 1);
}

function shortId(id: string): string {
  return id.slice(0, SHORT_ID);
}
