import type { On } from "claude-code";

import { togglePaneOn } from "../../pane/pane.service";

export function registerNetwork(on: On): void {
  on("command.run", { command: "http" }, async ($) => togglePaneOn($, "network"));
}
