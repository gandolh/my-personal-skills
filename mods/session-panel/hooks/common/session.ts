import type { AgentInfo, EngineInterface, SessionState } from "claude-code";

import { mask } from "./masking";

export async function sessionRoot($: EngineInterface): Promise<string> {
  return $.session.root().catch(() => "");
}

export async function sessionStatus($: EngineInterface): Promise<SessionState | undefined> {
  const info = await $.session.info().catch(() => undefined);
  return info?.state;
}

/** One character of the terminal in pixels. */
export type CellSize = { width: number; height: number };

export async function cellSize($: EngineInterface): Promise<CellSize | undefined> {
  const cell = await $.state.get({ plugin: "engine", key: "cellPixels" }).catch(() => undefined);
  return cell?.value;
}

export async function isWindowBlurred($: EngineInterface): Promise<boolean> {
  return (await windowFocus($)) === "blurred";
}

/** `unknown` until the terminal has said something about its focus. */
export async function windowFocus($: EngineInterface): Promise<"focused" | "blurred" | "unknown"> {
  const focus = await $.state.get({ plugin: "engine", key: "focus" }).catch(() => undefined);
  return focus?.value ?? "unknown";
}

export async function listedAgents($: EngineInterface): Promise<readonly AgentInfo[]> {
  const listed = await $.agent.list().catch(noAgents);
  return listed.map(maskedAgent);
}

export function logRecordingFailure($: EngineInterface, error: unknown): void {
  $.ui.log(`recording failed: ${mask(messageOf(error))}`, { to: "debug" });
}

export function messageOf(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function maskedAgent(info: AgentInfo): AgentInfo {
  return {
    ...info,
    description: mask(info.description),
    label: mask(info.label),
  };
}

function noAgents(): readonly AgentInfo[] {
  return [];
}
