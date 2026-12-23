import type { EngineInterface, ToolCallResult } from "claude-code";

import type { CallRecord, UseRecord } from "../../../types";
import { noteActivity } from "../../common/activity";
import { cutEnd, cutWhole } from "../../common/format";
import { mask } from "../../common/masking";
import { listedAgents, logRecordingFailure, messageOf, sessionRoot } from "../../common/session";
import {
  addBody,
  addCalls,
  addUse,
  changeCalls,
  changeUses,
  clearRecords,
  readAgentLabels,
  saveAgentLabel,
} from "./capture.repository";
import type { CallShape } from "./network/call-shape";
import { cutKey } from "./network/call-shape";
import { mcpAnswersPrivately } from "./network/mcp-calls";
import { settleKind, shapeToolCall } from "./network/network-calls";
import { answersPrivately, readsSecrets } from "./network/private-answers";
import { toStoredBody } from "./stored-bodies";
import type { ToolCall } from "./tool-call";
import type { UseShape } from "./tool-uses";
import { callIdOf, outcomeOf, shapeUse } from "./tool-uses";

/** What the other features read of it: the calls and uses stand the oldest first. */
export { readAgentLabels, readBodies, readCalls, readUses } from "./capture.repository";

type Recording = {
  started: Started;
  records: readonly CallRecord[];
  useShape: UseShape | null;
  isPrivate: boolean;
  isBackground: boolean;
};

type Started = {
  id: string;
  agent: string;
  tool: string;
  startedAt: number;
};

type Ended = {
  text: string;
  summary: string;
  endedAt: number;
};

type CallFinish = {
  ids: ReadonlySet<string>;
  isError: boolean;
  isDenied: boolean;
  isReadOnly: boolean;
  summary: string;
  endedAt: number;
};

const SUMMARY_LIMIT = 120;

const CALL_TEXT_LIMIT = 300;

const MASK_WINDOW = 2000;

const AGENT_LABEL_LIMIT = 24;

const WRAPPER_TAG = /<\/?[A-Za-z][\w-]*>/g;

export async function startRecording($: EngineInterface, call: ToolCall): Promise<Recording | null> {
  const shapes = shapeToolCall(call.tool, call.args);
  const useShape = shapeUse(call.tool, call.args, await sessionRoot($));
  if (shapes.length === 0 && useShape === null) {
    return null;
  }
  const started = await startCall($, call);
  const records = shapes.map((shape, index) => toCallRecord(shape, index, started));
  const recording: Recording = {
    started,
    records,
    useShape,
    isPrivate: isPrivateCall(call, shapes),
    isBackground: call.args.run_in_background === true,
  };
  try {
    await saveStart($, recording);
  } catch (error) {
    logRecordingFailure($, error);
  }
  return recording;
}

async function saveStart($: EngineInterface, recording: Recording): Promise<void> {
  const { started, records, useShape } = recording;
  if (started.agent !== "") {
    await nameAgent($, started.agent);
  }
  if (records.length > 0) {
    await addCalls($, records);
  }
  if (useShape !== null) {
    await addUse($, toUseRecord(useShape, started));
  }
}

export async function finishRecording($: EngineInterface, recording: Recording, ran: ToolCallResult): Promise<void> {
  try {
    await saveFinish($, recording, ran);
  } catch (error) {
    logRecordingFailure($, error);
  }
}

export async function failRecording($: EngineInterface, recording: Recording, error: unknown): Promise<void> {
  const text = messageOf(error);
  await finishRecording($, recording, { result: text, text, isError: true });
}

async function saveFinish($: EngineInterface, recording: Recording, ran: ToolCallResult): Promise<void> {
  const text = resultText(ran);
  const ended: Ended = {
    text,
    summary: summaryOf(text),
    endedAt: await $.clock.now(),
  };
  noteActivity(ended.endedAt);
  if (recording.useShape !== null) {
    const outcome = outcomeOf(ran);
    await changeUses($, (use) =>
      finishUse(use, recording.started.id, outcome, {
        ...ended,
        summary: privateSummary(recording.isPrivate, ended.summary),
      }),
    );
  }
  if (recording.records.length > 0) {
    await finishCalls($, recording, ran, ended);
  }
}

export function forgetRecords($: EngineInterface): Promise<void> {
  return clearRecords($);
}

async function startCall($: EngineInterface, call: ToolCall): Promise<Started> {
  const startedAt = await $.clock.now();
  noteActivity(startedAt);
  return {
    id: callId(call.toolUseId),
    agent: call.agentId,
    tool: call.tool,
    startedAt,
  };
}

function isPrivateCall(call: ToolCall, shapes: readonly CallShape[]): boolean {
  if (shapes.some((shape) => answersPrivately(shape.target))) {
    return true;
  }
  if (shapes.some(isPrivateMcp)) {
    return true;
  }
  return typeof call.args.command === "string" && readsSecrets(call.args.command);
}

function isPrivateMcp(shape: CallShape): boolean {
  return shape.via === "MCP" && mcpAnswersPrivately(shape.method);
}

function callId(toolUseId: string): string {
  if (toolUseId !== "") {
    return toolUseId;
  }
  return crypto.randomUUID();
}

async function nameAgent($: EngineInterface, agentId: string): Promise<void> {
  if ((await readAgentLabels($))[agentId] !== undefined) {
    return;
  }
  const listed = await listedAgents($);
  const found = listed.find((agent) => agent.id === agentId);
  const label = mask(found?.type || found?.description || agentId).slice(0, AGENT_LABEL_LIMIT);
  await saveAgentLabel($, agentId, label);
}

function toCallRecord(shape: CallShape, index: number, started: Started): CallRecord {
  return {
    ...shape,
    id: callIdOf(started.id, index),
    agent: started.agent,
    tool: started.tool,
    group: cutWhole(mask(shape.group), CALL_TEXT_LIMIT),
    method: cutWhole(mask(shape.method), CALL_TEXT_LIMIT),
    target: cutEnd(mask(shape.target), CALL_TEXT_LIMIT),
    endpoint: cutKey(mask(shape.endpoint), CALL_TEXT_LIMIT),
    subject: cutKey(mask(shape.subject), CALL_TEXT_LIMIT),
    isDone: false,
    isError: false,
    isDenied: false,
    summary: "",
    startedAt: started.startedAt,
    endedAt: 0,
  };
}

function toUseRecord(shape: UseShape, started: Started): UseRecord {
  return {
    ...shape,
    id: started.id,
    agent: started.agent,
    tool: started.tool,
    outcome: "running",
    summary: "",
    startedAt: started.startedAt,
    endedAt: 0,
  };
}

function finishUse(use: UseRecord, id: string, outcome: UseRecord["outcome"], ended: Ended): UseRecord {
  if (use.id !== id) {
    return use;
  }
  return {
    ...use,
    outcome,
    summary: failureSummary(outcome, ended.summary),
    endedAt: ended.endedAt,
    size: ended.text.length,
  };
}

async function finishCalls($: EngineInterface, recording: Recording, ran: ToolCallResult, ended: Ended): Promise<void> {
  const { records, started } = recording;
  const owner = records[records.length - 1];
  if (owner === undefined) {
    return;
  }
  const isDenied = ran.deny !== undefined;
  const isError = ran.isError === true || isDenied;
  const isPrivate = recording.isPrivate;
  const isKept = !isError && !isPrivate && !recording.isBackground && ended.text.length > 0;
  const finish: CallFinish = {
    ids: new Set(records.map((record) => record.id)),
    isError,
    isDenied,
    isReadOnly: ran.isReadOnly === true,
    summary: privateSummary(isPrivate, ended.summary),
    endedAt: ended.endedAt,
  };
  await changeCalls($, (call) => finishCall(call, finish));
  if (!isKept) {
    return;
  }
  await addBody($, owner.endpoint, toStoredBody(owner.id, started.startedAt, ended.text));
}

function finishCall(call: CallRecord, finish: CallFinish): CallRecord {
  if (!finish.ids.has(call.id)) {
    return call;
  }
  const kind = settleKind(call.kind, finish.isReadOnly);
  return {
    ...call,
    kind,
    isDone: true,
    isError: finish.isError,
    isDenied: finish.isDenied,
    summary: callSummary(finish, kind),
    endedAt: finish.endedAt,
  };
}

function callSummary(finish: CallFinish, kind: CallRecord["kind"]): string {
  if (finish.isError) {
    return `error · ${finish.summary}`;
  }
  if (kind === "R") {
    return "";
  }
  return finish.summary;
}

function failureSummary(outcome: UseRecord["outcome"], summary: string): string {
  if (outcome === "ok") {
    return "";
  }
  return summary;
}

function privateSummary(isPrivate: boolean, summary: string): string {
  if (isPrivate) {
    return "";
  }
  return summary;
}

function summaryOf(text: string): string {
  const line = firstLine(withoutTags(text)).slice(0, MASK_WINDOW);
  return mask(line).slice(0, SUMMARY_LIMIT);
}

function resultText(ran: ToolCallResult): string {
  if (ran.deny !== undefined) {
    return ran.deny;
  }
  if (typeof ran.text === "string") {
    return ran.text;
  }
  return "";
}

function withoutTags(text: string): string {
  return text.replace(WRAPPER_TAG, "");
}

function firstLine(text: string): string {
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed !== "") {
      return trimmed;
    }
  }
  return "";
}
