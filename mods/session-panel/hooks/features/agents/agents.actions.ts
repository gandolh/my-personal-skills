import type { EngineInterface } from "claude-code";

import { changeOpenAgent } from "./agents.repository";
import { showAgent } from "./agents.service";

export function openAgent($: EngineInterface, id: string): () => Promise<void> {
  return function onPress() {
    return showAgent($, id);
  };
}

export function openTranscript($: EngineInterface, agentId: string): () => Promise<void> {
  return async function onPress() {
    await $.ui.view({ agentId }).catch(() => undefined);
  };
}

export function togglePrompt($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeOpenAgent($, (open) => ({ isPromptOpen: !open.isPromptOpen }));
  };
}

export function toggleReport($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return changeOpenAgent($, (open) => ({ isReportOpen: !open.isReportOpen }));
  };
}
