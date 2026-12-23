import type { EngineInterface } from "claude-code";

import { showAgent } from "../agents/agents.service";

export function openMainPage($: EngineInterface): () => Promise<void> {
  return function onPress() {
    return showAgent($, "main");
  };
}
