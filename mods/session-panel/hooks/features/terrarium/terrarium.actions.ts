import type { EngineInterface } from "claude-code";

import { redrawPane } from "../../pane/pane.service";
import { showAgent } from "../agents/agents.service";
import { nudge, playOn } from "./show";
import { MAIN } from "./world/actors";

/** Claude shows who the character is, and the pane stays on the scene. Where Claude can't, the agent's page opens. */
export function openFromScene($: EngineInterface, id: string, requestId: string): () => Promise<void> {
  return async function onPress() {
    nudge(id);
    playOn($, requestId);
    if (await isShownByClaude($, id)) {
      await redrawPane($);
    } else {
      await showAgent($, id);
    }
  };
}

async function isShownByClaude($: EngineInterface, id: string): Promise<boolean> {
  const answer = await $.ui.view(id === MAIN ? {} : { agentId: id }).catch(() => null);
  return answer !== null && answer.deny === undefined;
}
