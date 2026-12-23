import type { On } from "claude-code";

import { togglePaneOn } from "../../pane/pane.service";
import { closeCall } from "./network.service";

export function registerNetwork(on: On): void {
  on("command.run", { command: "http" }, async ($) => {
    await closeCall($);
    return togglePaneOn($, "network");
  });
}
