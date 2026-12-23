import type { EngineInterface, RenderElement } from "claude-code";

import { joinMeta, repeatText } from "../../common/format";
import { toggleFold } from "../../pane/pane.actions";
import { isFolded } from "../../pane/pane.service";
import { Section } from "../../ui/components";
import type { CallGroup } from "./call-rows";
import { callRow, callTime, groupCalls, viaOf } from "./call-rows";
import type { NetworkView } from "./network.context";
import { openCall } from "./network.actions";

export function activitySection($: EngineInterface, context: NetworkView, group: CallGroup): RenderElement {
  const key = `group:${group.name}`;
  return Section(context.kit, {
    foldKey: key,
    title: group.name,
    metaLead: viaOf(group.calls),
    meta: joinMeta(String(group.calls.length), callTime(context, group.last)),
    isFolded: isFolded(context, key),
    onToggle: toggleFold($, key),
    rows: groupCalls(group.calls, (call) => call.endpoint).map((endpoint) =>
      callRow(context, {
        pressKey: `row:${endpoint.name}`,
        call: endpoint.last,
        label: endpoint.last.target,
        meta: joinMeta(repeatText(endpoint.calls.length), callTime(context, endpoint.last)),
        onPress: openCall($, endpoint.name),
      }),
    ),
  });
}
