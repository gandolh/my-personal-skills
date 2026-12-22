import type { AgentInfo, EngineInterface } from "claude-code";

import type { AgentRun } from "../../../types";
import { listedAgents } from "../../common/session";
import type { AgentFile } from "./agent-files";
import { listAgentFiles, readSavedRun } from "./agent-files";
import { addMissingRuns, changeRun, readRestoredSession, readRuns, saveRestoredSession } from "./agents.repository";
import type { EndedOutcome } from "./agents.service";
import { shortLine } from "./agents.service";

const UNLISTED_GRACE_MS = 10_000;

const MAX_RESTORED = 400;

const READ_BATCH = 20;

const ENDED_STATUSES: readonly string[] = ["completed", "failed", "killed"];

export async function checkRuns($: EngineInterface): Promise<void> {
  await restoreRuns($).catch(ignoreFailure);
  await settleRuns($).catch(ignoreFailure);
}

export async function hasRunningAgents($: EngineInterface): Promise<boolean> {
  return Object.values(await readRuns($)).some((run) => run.outcome === "running");
}

async function settleRuns($: EngineInterface): Promise<void> {
  const running = Object.values(await readRuns($)).filter(isSettleable);
  if (running.length === 0) {
    return;
  }
  const listed = new Map((await $.agent.list()).map((agent) => [agent.id, agent]));
  const now = await $.clock.now();
  for (const run of running) {
    const outcome = outcomeNow(run, listed.get(run.id), now);
    if (outcome !== "running") {
      await changeRun($, run.id, (kept) => endedRun(kept ?? run, outcome, now));
    }
  }
}

async function restoreRuns($: EngineInterface): Promise<void> {
  const id = await $.session.id();
  if ((await readRestoredSession($)) === id) {
    return;
  }
  await saveRestoredSession($, id);
  const { transcriptPath } = await $.session.info();
  if (transcriptPath === "") {
    return;
  }
  const known = await readRuns($);
  const files = (await listAgentFiles($, transcriptPath))
    .filter((file) => known[file.id] === undefined)
    .sort((a, b) => b.writtenAt - a.writtenAt)
    .slice(0, MAX_RESTORED);
  const saved = await readSavedRuns($, files);
  const listed = await listedAgents($);
  const live = new Set(listed.filter(isLive).map((agent) => agent.id));
  await addMissingRuns(
    $,
    saved.map((run) => liveAgain(run, live.has(run.id))),
  );
}

async function readSavedRuns($: EngineInterface, files: readonly AgentFile[]): Promise<AgentRun[]> {
  const saved: AgentRun[] = [];
  for (let from = 0; from < files.length; from += READ_BATCH) {
    const batch = await Promise.all(
      files.slice(from, from + READ_BATCH).map((file) => readSavedRun($, file).then(maskedRun).catch(noRun)),
    );
    saved.push(...batch.filter((run) => run !== null));
  }
  return saved;
}

function isLive(agent: AgentInfo): boolean {
  return !ENDED_STATUSES.includes(agent.status);
}

function liveAgain(run: AgentRun, isStillLive: boolean): AgentRun {
  if (!isStillLive) {
    return run;
  }
  return { ...run, outcome: "running", endedAt: 0 };
}

function maskedRun(run: AgentRun): AgentRun {
  return { ...run, description: shortLine(run.description) };
}

function ignoreFailure(): void {}

function noRun(): null {
  return null;
}

function isSettleable(run: AgentRun): boolean {
  return run.outcome === "running" && run.isWorkflow !== true;
}

function outcomeNow(run: AgentRun, listed: AgentInfo | undefined, now: number): AgentRun["outcome"] {
  if (listed === undefined) {
    return unlistedOutcome(run, now);
  }
  switch (listed.status) {
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    case "killed":
      return "stopped";
    default:
      return "running";
  }
}

function unlistedOutcome(run: AgentRun, now: number): AgentRun["outcome"] {
  if (now - run.startedAt < UNLISTED_GRACE_MS) {
    return "running";
  }
  return "stopped";
}

function endedRun(run: AgentRun, outcome: EndedOutcome, now: number): AgentRun {
  if (run.outcome !== "running") {
    return run;
  }
  return { ...run, outcome, endedAt: now };
}
