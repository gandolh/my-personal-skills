import type { On } from "claude-code";

import { redrawPane } from "../../pane/pane.service";
import { showAgent } from "../agents/agents.service";
import { playOn, pointAt } from "./show";

const PANE_REQUEST = "session-panel";

/** What the scene's own small program tells the mod: where the pointer is, and what was clicked. */
export function registerTerrarium(on: On): void {
  on("ui.message", { requestId: PANE_REQUEST, element: ["scene", "scene-over"] }, async ($, e, next) => {
    const pointed = pointAt(e.data);
    if (pointed.isChanged) {
      await redrawPane($);
    }
    const id = pointed.open || clickedBlock(e.data);
    if (id !== "") {
      await showAgent($, id);
    }
    playOn($, e.requestId);
    return next(e);
  });
}

/** The scene drawn with characters names the agent itself. */
function clickedBlock(data: unknown): string {
  if (typeof data !== "object" || data === null || !("open" in data)) {
    return "";
  }
  return typeof data.open === "string" ? data.open : "";
}
