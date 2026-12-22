import type { EngineInterface, RenderElement } from "claude-code";

import type { PaneView } from "../../pane/pane.service";
import { Choice, Note } from "../../ui/components";
import { activitySection } from "./activity.view";
import { groupCalls } from "./call-rows";
import { diffSections } from "./diff.view";
import { writesSections } from "./writes.view";
import type { NetworkView } from "./network.context";
import { loadNetworkView } from "./network.context";
import { NETWORK_VIEWS, selectNetworkView } from "./network.actions";

export async function drawNetwork($: EngineInterface, view: PaneView): Promise<RenderElement[]> {
  const context = await loadNetworkView($, view);
  return [drawSubTabs($, context), ...drawShown($, context)];
}

function drawShown($: EngineInterface, context: NetworkView): RenderElement[] {
  const { kit, calls, shown } = context;
  if (shown.view === "diff") {
    return diffSections($, context);
  }
  if (calls.length === 0) {
    return [Note(kit, "No network calls yet.")];
  }
  const groups = groupCalls(calls, (call) => call.group);
  if (shown.view === "writes") {
    return writesSections($, context, groups);
  }
  return groups.map((group) => activitySection($, context, group));
}

function drawSubTabs($: EngineInterface, { kit, shown }: NetworkView): RenderElement {
  return Choice(kit, {
    name: "net",
    value: shown.view,
    options: NETWORK_VIEWS,
    onSelect: selectNetworkView($),
  });
}
