import type { EngineInterface, RenderElement } from "claude-code";

import type { PaneView } from "../../pane/pane.service";
import { Choice, Note } from "../../ui/components";
import { activitySection } from "./activity.view";
import { groupCalls } from "./call-rows";
import { callPage } from "./diff.view";
import { writesSections } from "./writes.view";
import type { NetworkView } from "./network.context";
import { loadNetworkView } from "./network.context";
import { NETWORK_VIEWS, selectNetworkView } from "./network.actions";

/** The list, or the page of one call. `servers` is the section that ends the list of Activity. */
export async function drawNetwork(
  $: EngineInterface,
  view: PaneView,
  servers: RenderElement | null,
): Promise<RenderElement[]> {
  const context = await loadNetworkView($, view);
  if (context.shown.endpoint !== "") {
    return callPage($, context);
  }
  const list = [drawSubTabs($, context), ...drawList($, context)];
  return servers === null || context.shown.view !== "activity" ? list : [...list, servers];
}

function drawList($: EngineInterface, context: NetworkView): RenderElement[] {
  const { kit, calls, shown } = context;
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
