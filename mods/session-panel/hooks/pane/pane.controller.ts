import type { On } from "claude-code";

import { chooseTab, tabAtPlace } from "./pane.service";

const PANE_REQUEST = "session-panel";

/** The two ways to a tab in the terminal: a press on the row of tabs, and a digit while the pane has the keyboard. */
export function registerPane(on: On): void {
  on("ui.message", { requestId: PANE_REQUEST, element: "tabs" }, async ($, e, next) => {
    const tab = pressedTab(e.data);
    if (tab !== "") {
      await chooseTab($, tab);
    }
    return next(e);
  });

  on(
    "ui.key",
    { component: "Pane", requestId: PANE_REQUEST, key: ["1", "2", "3", "4", "5", "6", "7", "8", "9"] },
    async ($, e, next) => {
      const tab = e.ctrl === true || e.meta === true ? "" : tabAtPlace(Number(e.key));
      if (tab === "") {
        return next(e);
      }
      await chooseTab($, tab);
      return {};
    },
  );
}

function pressedTab(data: unknown): string {
  if (typeof data !== "object" || data === null || !("tab" in data)) {
    return "";
  }
  return typeof data.tab === "string" ? data.tab : "";
}
