import type { EngineInterface, FsEntry } from "claude-code";

import type { AgentRun } from "../../../types";

export type AgentFile = {
  id: string;
  metaPath: string;
  transcriptPath: string;
  writtenAt: number;
};

type SavedAgent = {
  type: string;
  description: string;
  model: string;
  parentId: string;
  isFinished: boolean;
};

const META_NAME = /^agent-(.+)\.meta\.json$/;

const TRANSCRIPT_END = /\.jsonl$/;

const FIRST_TIMESTAMP = /"timestamp":"([^"]+)"/;

const HEAD_BYTES = 16_384;

export async function listAgentFiles($: EngineInterface, sessionTranscript: string): Promise<AgentFile[]> {
  const folder = `${sessionTranscript.replace(TRANSCRIPT_END, "")}/subagents`;
  if (!(await $.fs.exists(folder))) {
    return [];
  }
  return agentFilesIn(folder, await $.fs.list(folder));
}

function agentFilesIn(folder: string, entries: readonly FsEntry[]): AgentFile[] {
  const writtenAt = new Map(entries.map((entry) => [entry.name, entry.mtimeMs]));
  return entries.flatMap((entry) => {
    const id = META_NAME.exec(entry.name)?.[1];
    if (id === undefined) {
      return [];
    }
    const transcript = `agent-${id}.jsonl`;
    return [
      {
        id,
        metaPath: `${folder}/${entry.name}`,
        transcriptPath: `${folder}/${transcript}`,
        writtenAt: writtenAt.get(transcript) ?? entry.mtimeMs,
      },
    ];
  });
}

export async function readSavedRun($: EngineInterface, file: AgentFile): Promise<AgentRun> {
  const saved = savedAgentOf(JSON.parse(await $.fs.read(file.metaPath)));
  const head = await $.fs.read(file.transcriptPath, { offset: 0, length: HEAD_BYTES }).catch(noText);
  return {
    id: file.id,
    parentId: saved.parentId,
    description: saved.description,
    type: saved.type,
    model: saved.model,
    prompt: "",
    isPromptCut: false,
    report: "",
    isReportCut: false,
    outcome: savedOutcome(saved),
    tokens: 0,
    startedAt: startOf(head) ?? file.writtenAt,
    endedAt: file.writtenAt,
  };
}

function savedAgentOf(meta: unknown): SavedAgent {
  return {
    type: textField(meta, "agentType"),
    description: textField(meta, "description"),
    model: textField(meta, "model"),
    parentId: textField(meta, "parentAgentId"),
    isFinished: field(meta, "finished") === true,
  };
}

function savedOutcome(saved: SavedAgent): AgentRun["outcome"] {
  if (saved.isFinished) {
    return "completed";
  }
  return "stopped";
}

function startOf(head: string): number | null {
  const at = Date.parse(FIRST_TIMESTAMP.exec(head)?.[1] ?? "");
  if (Number.isNaN(at)) {
    return null;
  }
  return at;
}

function textField(meta: unknown, name: string): string {
  const value = field(meta, name);
  if (typeof value !== "string") {
    return "";
  }
  return value;
}

function field(meta: unknown, name: string): unknown {
  if (typeof meta !== "object" || meta === null) {
    return undefined;
  }
  return Object.entries(meta).find(([key]) => key === name)?.[1];
}

function noText(): string {
  return "";
}
