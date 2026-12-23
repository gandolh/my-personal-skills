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
    if (pointed.open !== "") {
      await showAgent($, pointed.open);
    }
    playOn($, e.requestId);
    return next(e);
  });
}
