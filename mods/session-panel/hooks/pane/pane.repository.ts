import { atom, read, update } from "claude-code";
import type { EngineInterface } from "claude-code";

import type { PaneState } from "../../types";

const FIRST: PaneState = { tab: "", folded: [] };

const pane = atom({ plugin: "session-panel", key: "pane" } as const, FIRST, { shape: "pane-7" });

const beat = atom({ plugin: "session-panel", key: "beat" } as const, 0);

export function readPane($: EngineInterface): Promise<PaneState> {
  return read($, pane);
}

export async function changePane($: EngineInterface, change: (state: PaneState) => Partial<PaneState>): Promise<void> {
  await update($, pane, (state) => ({ ...state, ...change(state) }));
}

export function readBeat($: EngineInterface): Promise<number> {
  return read($, beat);
}

export async function countBeat($: EngineInterface): Promise<void> {
  await update($, beat, (count) => count + 1);
}
