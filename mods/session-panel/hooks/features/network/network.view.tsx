import type { EngineInterface, RenderElement } from "claude-code";

import { turnPage } from "../../pane/pane.actions";
import type { PaneView } from "../../pane/pane.service";
import { Choice } from "../../ui/components";
import type { ListGroup } from "../../ui/pages";
import { NEWEST_FIRST, noteGroup, PagedList } from "../../ui/pages";
import { activityGroup } from "./activity.view";
import { groupCalls } from "./call-rows";
import { callPage } from "./diff.view";
import { writesGroups } from "./writes.view";
import type { NetworkView } from "./network.context";
import { loadNetworkView } from "./network.context";
import { NETWORK_VIEWS, selectNetworkView } from "./network.actions";

/** Activity and Writes over the list, and the blank row under them. */
const HEAD_ROWS = 2;

/** The list, or the page of one call. `servers` is the group that ends the list of Activity. */
export async function drawNetwork(
  $: EngineInterface,
  view: PaneView,
  servers: ListGroup | null,
): Promise<RenderElement[]> {
  const context = await loadNetworkView($, view);
  if (context.shown.endpoint !== "") {
    return callPage($, context);
  }
  const groups = listGroups($, context);
  const list = PagedList(view.kit, {
    groups: servers === null || context.shown.view !== "activity" ? groups : [...groups, servers],
    room: view.room - HEAD_ROWS,
    page: view.page,
    words: NEWEST_FIRST,
    onTurn: turnPage($, view.tab),
  });
  return [drawSubTabs($, context), ...list];
}

function listGroups($: EngineInterface, context: NetworkView): ListGroup[] {
  const { kit, calls, shown } = context;
  if (calls.length === 0) {
    return [noteGroup(kit, "No network calls yet.")];
  }
  const groups = groupCalls(calls, (call) => call.group);
  if (shown.view === "writes") {
    return writesGroups($, context, groups);
  }
  return groups.map((group) => activityGroup($, context, group));
}

function drawSubTabs($: EngineInterface, { kit, shown }: NetworkView): RenderElement {
  return Choice(kit, {
    name: "net",
    value: shown.view,
    options: NETWORK_VIEWS,
    onSelect: selectNetworkView($),
  });
}
