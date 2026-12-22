import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { CallRecord, StoredBody, UseRecord } from "../../../types";
import { newestBodyAt, pushBody } from "./stored-bodies";

export type Bodies = Readonly<Record<string, readonly StoredBody[]>>;

const MAX_CALLS = 500;

const MAX_USES = 2000;

const MAX_ENDPOINTS_WITH_BODIES = 100;

const MAX_BODY_CHARS = 3_000_000;

const calls = atom({ plugin: "session-panel", key: "calls" } as const, []);

const uses = atom({ plugin: "session-panel", key: "uses" } as const, []);

const bodies = atom({ plugin: "session-panel", key: "bodies" } as const, {});

const agents = atom({ plugin: "session-panel", key: "agents" } as const, {});

export function readCalls($: EngineInterface): Promise<readonly CallRecord[]> {
  return read($, calls);
}

export function readUses($: EngineInterface): Promise<readonly UseRecord[]> {
  return read($, uses);
}

export function readBodies($: EngineInterface): Promise<Bodies> {
  return read($, bodies);
}

export function readAgentLabels($: EngineInterface): Promise<Readonly<Record<string, string>>> {
  return read($, agents);
}

export async function addCalls($: EngineInterface, records: readonly CallRecord[]): Promise<void> {
  await update($, calls, (list) => trimOldest([...list, ...records], MAX_CALLS, isKeptCall));
}

export async function changeCalls($: EngineInterface, change: (call: CallRecord) => CallRecord): Promise<void> {
  await update($, calls, (list) => list.map(change));
}

export async function addUse($: EngineInterface, use: UseRecord): Promise<void> {
  await update($, uses, (list) => trimOldest([...list, use], MAX_USES, isKeptUse));
}

export async function changeUses($: EngineInterface, change: (use: UseRecord) => UseRecord): Promise<void> {
  await update($, uses, (list) => list.map(change));
}

export async function addBody($: EngineInterface, endpoint: string, body: StoredBody): Promise<void> {
  await update($, bodies, (all) => keepNewestEndpoints({ ...all, [endpoint]: pushBody(all[endpoint], body) }));
}

export async function saveAgentLabel($: EngineInterface, agentId: string, label: string): Promise<void> {
  await update($, agents, (all) => ({ ...all, [agentId]: label }));
}

export async function clearRecords($: EngineInterface): Promise<void> {
  await update($, calls, () => []);
  await update($, uses, () => []);
  await update($, bodies, () => ({}));
  await update($, agents, () => ({}));
}

function trimOldest<T>(list: readonly T[], max: number, isKept: (item: T) => boolean): T[] {
  const excess = list.length - max;
  if (excess <= 0) {
    return [...list];
  }
  let toDrop = excess;
  const kept = list.filter((item) => {
    if (toDrop > 0 && !isKept(item)) {
      toDrop -= 1;
      return false;
    }
    return true;
  });
  return kept.slice(-max);
}

function isKeptCall(call: CallRecord): boolean {
  return !call.isDone || call.kind !== "R" || call.isError;
}

function isKeptUse(use: UseRecord): boolean {
  return use.outcome !== "ok" || use.op === "write";
}

function keepNewestEndpoints(all: Bodies): Bodies {
  const kept: [string, readonly StoredBody[]][] = [];
  let chars = 0;
  for (const entry of Object.entries(all).sort(byNewestBody)) {
    chars += storedChars(entry[1]);
    if (kept.length >= MAX_ENDPOINTS_WITH_BODIES || chars > MAX_BODY_CHARS) {
      break;
    }
    kept.push(entry);
  }
  return Object.fromEntries(kept);
}

function byNewestBody(a: [string, readonly StoredBody[]], b: [string, readonly StoredBody[]]): number {
  return newestBodyAt(b[1]) - newestBodyAt(a[1]);
}

function storedChars(list: readonly StoredBody[]): number {
  return JSON.stringify(list).length;
}
