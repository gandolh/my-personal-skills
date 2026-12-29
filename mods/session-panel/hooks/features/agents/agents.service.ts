import type { AgentInfo, AgentSpawnInput, AgentSpawnResult, EngineInterface } from "claude-code";

import type { AgentRun } from "../../../types";
import { noteActivity } from "../../common/activity";
import { cutWhole, oneLine } from "../../common/format";
import { mask } from "../../common/masking";
import { listedAgents, logRecordingFailure } from "../../common/session";
import { showTab } from "../../pane/pane.service";
import type { AgentNode } from "./agent-tree";
import { agentTree } from "./agent-tree";
import { changeRun, clearRuns, readRuns, saveOpenAgent } from "./agents.repository";

export const PROMPT_LIMIT = 6000;

export const REPORT_LIMIT = 2000;

const DESCRIPTION_LIMIT = 120;

type Cut = {
  text: string;
  isCut: boolean;
};

type Started = {
  id: string;
  model: string;
  startedAt: number;
};

type AgentSpawn = {
  input: AgentSpawnInput;
  result: AgentSpawnResult;
  requestedAt: number;
};

export type EndedOutcome = Exclude<AgentRun["outcome"], "running">;

type AgentStop = {
  agentId: string;
  type: string;
  text: string;
  outcome: EndedOutcome;
  endsNow: boolean;
};

export async function recordSpawn($: EngineInterface, spawn: AgentSpawn): Promise<void> {
  try {
    await saveSpawn($, spawn);
  } catch (error) {
    logRecordingFailure($, error);
  }
}

export async function recordStop($: EngineInterface, stop: AgentStop): Promise<void> {
  try {
    await saveStop($, stop);
  } catch (error) {
    logRecordingFailure($, error);
  }
}

/** One that Claude Code started for itself, such as the one that suggests the next prompt: it ends with no type. */
export async function isClaudeCodesOwn($: EngineInterface, id: string, type: string): Promise<boolean> {
  return type === "" && (await readRuns($))[id] === undefined;
}

async function saveSpawn($: EngineInterface, spawn: AgentSpawn): Promise<void> {
  const { input, result } = spawn;
  if (result.deny !== undefined || result.agentId === undefined) {
    return;
  }
  const run = newRun(input, {
    id: result.agentId,
    model: result.model,
    startedAt: spawn.requestedAt,
  });
  const isResume = input.resume !== undefined;
  await changeRun($, run.id, (known) => spawnedRun(known, run, isResume));
}

async function saveStop($: EngineInterface, stop: AgentStop): Promise<void> {
  const listed = await listedAgents($);
  const info = listed.find((agent) => agent.id === stop.agentId);
  const endedAt = await $.clock.now();
  noteActivity(endedAt);
  const report = maskedCut(stop.text, REPORT_LIMIT);
  const tokens = info?.tokenCount ?? 0;
  await changeRun($, stop.agentId, (known) => {
    const run = known ?? unknownRun(stop, info);
    if (run.outcome !== "running") {
      return withReport(endedAgain(run, stop, endedAt), report);
    }
    const ended = { outcome: stop.outcome, tokens, endedAt };
    return withReport({ ...run, ...ended }, report);
  });
}

function endedAgain(run: AgentRun, stop: AgentStop, endedAt: number): AgentRun {
  if (!stop.endsNow) {
    return run;
  }
  return { ...run, endedAt };
}

function withReport(run: AgentRun, report: Cut): AgentRun {
  if (report.text === "") {
    return run;
  }
  return { ...run, report: report.text, isReportCut: report.isCut };
}

/** Every agent as a tree, the active branches first. */
export async function loadAgentTree($: EngineInterface): Promise<AgentNode[]> {
  return agentTree(await readRuns($), await listedAgents($));
}

/** Opens one agent in the Agents tab: `main` for the main conversation, empty for the list. */
export async function showAgent($: EngineInterface, id: string): Promise<void> {
  await saveOpenAgent($, id);
  await showTab($, "agents");
  if (id === "main") {
    // The tab shows the agent that Claude shows, so Claude goes back as well.
    await $.ui.view({}).catch(() => undefined);
  }
}

export async function forgetAgents($: EngineInterface): Promise<void> {
  await clearRuns($);
  await saveOpenAgent($, "");
}

function newRun(spawn: AgentSpawnInput, started: Started): AgentRun {
  const prompt = maskedCut(spawn.prompt, PROMPT_LIMIT);
  return {
    id: started.id,
    parentId: spawn.parentAgentId ?? "",
    description: shortLine(spawn.description),
    type: spawn.subagentType,
    model: started.model,
    prompt: prompt.text,
    isPromptCut: prompt.isCut,
    report: "",
    isReportCut: false,
    outcome: "running",
    tokens: 0,
    startedAt: started.startedAt,
    endedAt: 0,
    isWorkflow: spawn.workflow !== undefined,
  };
}

function spawnedRun(known: AgentRun | undefined, run: AgentRun, isResume: boolean): AgentRun {
  if (known === undefined) {
    return run;
  }
  if (!isResume) {
    return withEnd(run, known);
  }
  if (known.endedAt < run.startedAt) {
    return resumedRun(known, run);
  }
  return { ...known, startedAt: run.startedAt };
}

function withEnd(run: AgentRun, stopped: AgentRun): AgentRun {
  return {
    ...run,
    outcome: stopped.outcome,
    report: stopped.report,
    isReportCut: stopped.isReportCut,
    tokens: stopped.tokens,
    endedAt: stopped.endedAt,
  };
}

function resumedRun(known: AgentRun, run: AgentRun): AgentRun {
  return {
    ...known,
    outcome: "running",
    tokens: 0,
    startedAt: run.startedAt,
    endedAt: 0,
  };
}

function unknownRun(stop: AgentStop, info: AgentInfo | undefined): AgentRun {
  return {
    id: stop.agentId,
    parentId: info?.parentId ?? "",
    description: shortLine(info?.description ?? ""),
    type: info?.type || stop.type,
    model: info?.model ?? "",
    prompt: "",
    isPromptCut: false,
    report: "",
    isReportCut: false,
    outcome: "running",
    tokens: 0,
    startedAt: info?.startTime ?? 0,
    endedAt: 0,
  };
}

export function shortLine(text: string): string {
  return cutWhole(oneLine(mask(text)), DESCRIPTION_LIMIT);
}

function maskedCut(text: string, limit: number): Cut {
  const masked = mask(text);
  return { text: cutWhole(masked, limit), isCut: masked.length > limit };
}
