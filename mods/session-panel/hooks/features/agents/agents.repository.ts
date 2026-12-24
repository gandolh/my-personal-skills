import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { AgentRun, OpenAgent } from "../../../types";
import { FIRST_SECTION } from "../../common/open-section";

export type Runs = Readonly<Record<string, AgentRun>>;

const MAX_RUNS = 400;

const MAX_TEXTS = 100;

const runs = atom({ plugin: "session-panel", key: "runs" } as const, {});

const restoredSession = atom({ plugin: "session-panel", key: "restoredSession" } as const, "");

const NONE: OpenAgent = { id: "", section: FIRST_SECTION, isPromptWhole: false, isReportWhole: false };

const openAgent = atom({ plugin: "session-panel", key: "openAgent" } as const, NONE, { shape: "open-agent-3" });

export function readOpenAgent($: EngineInterface): Promise<OpenAgent> {
  return read($, openAgent);
}

export async function changeOpenAgent(
  $: EngineInterface,
  change: (open: OpenAgent) => Partial<OpenAgent>,
): Promise<void> {
  await update($, openAgent, (open) => ({ ...open, ...change(open) }));
}

/** Another page starts anew: on its first section, and its texts at their first rows. */
export async function saveOpenAgent($: EngineInterface, id: string): Promise<void> {
  await update($, openAgent, () => ({ ...NONE, id }));
}

export function readRuns($: EngineInterface): Promise<Runs> {
  return read($, runs);
}

export async function changeRun(
  $: EngineInterface,
  id: string,
  change: (run: AgentRun | undefined) => AgentRun,
): Promise<void> {
  await update($, runs, (all) => keepNewestRuns({ ...all, [id]: change(all[id]) }));
}

export async function clearRuns($: EngineInterface): Promise<void> {
  await update($, runs, () => ({}));
}

export async function addMissingRuns($: EngineInterface, saved: readonly AgentRun[]): Promise<void> {
  await update($, runs, (all) =>
    keepNewestRuns({
      ...Object.fromEntries(saved.map((run) => [run.id, run])),
      ...all,
    }),
  );
}

export function readRestoredSession($: EngineInterface): Promise<string> {
  return read($, restoredSession);
}

export async function saveRestoredSession($: EngineInterface, id: string): Promise<void> {
  await update($, restoredSession, () => id);
}

function keepNewestRuns(all: Runs): Runs {
  const entries = Object.entries(all);
  if (entries.length <= MAX_TEXTS) {
    return all;
  }
  return Object.fromEntries(
    entries
      .sort(byRunningThenNewest)
      .slice(0, MAX_RUNS)
      .map(([id, run], index) => [id, withoutOldTexts(run, index)]),
  );
}

function withoutOldTexts(run: AgentRun, index: number): AgentRun {
  if (index < MAX_TEXTS) {
    return run;
  }
  return {
    ...run,
    prompt: "",
    report: "",
    isPromptCut: false,
    isReportCut: false,
  };
}

function byRunningThenNewest(a: [string, AgentRun], b: [string, AgentRun]): number {
  const running = runningRank(b[1]) - runningRank(a[1]);
  if (running !== 0) {
    return running;
  }
  return b[1].startedAt - a[1].startedAt;
}

function runningRank(run: AgentRun): number {
  if (run.outcome === "running") {
    return 1;
  }
  return 0;
}
