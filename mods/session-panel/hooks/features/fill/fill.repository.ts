import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { ContextFill } from "../../../types";

const NONE: ContextFill = { tokens: 0, doubted: 0, compactedAt: 0, limits: null };

const fill = atom({ plugin: "session-panel", key: "fill" } as const, NONE, { shape: "fill-1" });

export function readFill($: EngineInterface): Promise<ContextFill> {
  return read($, fill);
}

export function changeFill($: EngineInterface, change: (known: ContextFill) => ContextFill): Promise<ContextFill> {
  return update($, fill, change);
}

export async function clearFill($: EngineInterface): Promise<void> {
  await update($, fill, () => NONE);
}
