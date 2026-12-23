import type { EngineInterface } from "claude-code";

import { joinMeta, repeatText } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import type { ListGroup } from "../../ui/pages";
import { foldingGroup } from "../../ui/pages";
import type { CallGroup } from "./call-rows";
import { callRow, callTime, groupCalls, viaOf } from "./call-rows";
import type { NetworkView } from "./network.context";
import { openCall } from "./network.actions";

export function activityGroup($: EngineInterface, context: NetworkView, group: CallGroup): ListGroup {
  const key = `group:${group.name}`;
  return foldingGroup(context.kit, {
    foldKey: key,
    title: group.name,
    metaLead: viaOf(group.calls),
    meta: joinMeta(String(group.calls.length), callTime(context, group.last)),
    isFolded: isFolded(context, key),
    onToggle: toggleFold($, key),
    blocks: groupCalls(group.calls, (call) => call.endpoint).map((endpoint) => ({
      element: callRow(context, {
        pressKey: `row:${endpoint.name}`,
        call: endpoint.last,
        label: endpoint.last.target,
        meta: joinMeta(repeatText(endpoint.calls.length), callTime(context, endpoint.last)),
        onPress: openCall($, endpoint.name),
      }),
      rows: 1,
    })),
  });
}
