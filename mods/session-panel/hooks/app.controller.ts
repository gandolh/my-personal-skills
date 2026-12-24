import type { EngineInterface, On } from "claude-code";

import {
  drawTab,
  drawUnderTabs,
  fillsRoom,
  forgetConversation,
  isAnythingRunning,
  listTabs,
  onKnownTab,
  startFeatures,
  updateFeatures,
} from "./features";
import { drawFrame, drawWidget } from "./pane/pane.view";
import { registerPane } from "./pane/pane.controller";
import {
  forgetPane,
  isDrawingDue,
  keepShownTabs,
  openPane,
  readPaneView,
  redrawPane,
  roomOver,
  togglePane,
} from "./pane/pane.service";

const BEAT_MS = 5000;
const PANE_REQUEST = "session-panel";

let isOpenedAtStart = false;

/** The hooks a mod can have only once: the session's start and end, and the pane. */
export function registerApp(on: On): void {
  registerPane(on);

  on("session.start", async ($, e, next) => {
    $.clock.every(BEAT_MS, () => {
      void beat($).catch(() => undefined);
    });
    await $.command.register({
      name: "panel",
      description:
        "Show or hide the session pane: agents, files, network calls, MCP servers, open questions, notes and the quota",
    });
    await startFeatures($, e.surface === "terminal" && e.isInteractive);
    return next(e);
  });

  on("session.end", async ($, e, next) => {
    if (e.reason === "clear" || e.reason === "resume") {
      await forgetPane($).catch(() => undefined);
      await forgetConversation($).catch(() => undefined);
    }
    return next(e);
  });

  on("session.state", async ($, e, next) => {
    const result = await next(e);
    await redrawPane($).catch(() => undefined);
    return result;
  });

  on("command.run", { command: "panel" }, async ($) => togglePane($));

  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (e.viewport?.isFullscreen === true && !isOpenedAtStart) {
      isOpenedAtStart = true;
      void openPane($).catch(() => undefined);
    }
    return next(e);
  });

  on("ui.render", { component: "Pane", requestId: PANE_REQUEST }, async ($, e) => {
    const known = onKnownTab(await readPaneView($, e));
    const { meters, rows } = await drawUnderTabs($, known);
    const view = { ...known, room: roomOver(known.kit, rows) };
    if (e.props.placement === "widget") {
      return drawWidget(view, [...(await drawTab($, { ...view, tab: "" })), meters]);
    }
    const tabs = await listTabs($, view);
    if (view.kit.isTerminal) {
      keepShownTabs(tabs.map(({ name }) => name));
    }
    return drawFrame($, view, { tabs, body: await drawTab($, view), isFixed: fillsRoom(view), under: meters });
  });
}

async function beat($: EngineInterface): Promise<void> {
  if (await isDrawingDue($, await isAnythingRunning($))) {
    await updateFeatures($);
    await redrawPane($);
  }
}
