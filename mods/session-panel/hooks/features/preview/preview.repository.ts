import type { EngineInterface } from "claude-code";
import { atom, read, update } from "claude-code";

import type { PreviewState } from "../../../types";

export const NO_FILE: PreviewState = { path: "", at: 1 };

const preview = atom({ plugin: "session-panel", key: "preview" } as const, NO_FILE, { shape: "preview-2" });

export function readPreview($: EngineInterface): Promise<PreviewState> {
  return read($, preview);
}

export async function changePreview(
  $: EngineInterface,
  change: (state: PreviewState) => Partial<PreviewState>,
): Promise<void> {
  await update($, preview, (state) => ({ ...state, ...change(state) }));
}
