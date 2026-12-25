import type { EngineInterface, RenderElement } from "claude-code";

import type { Kit } from "../ui/components";
import { Choice } from "../ui/components";
import { selectTab } from "./pane.actions";
import type { PaneView } from "./pane.service";
import { drawLabel } from "./tab-label";
import type { Tab } from "./tab-places";
import { TAB_ROWS, placeTabs } from "./tab-places";

/** Questions and Notes: the pencil alone on a line looks like a mistake. */
const LAST_TOGETHER = 2;

export function drawTabRow($: EngineInterface, view: PaneView, tabs: readonly Tab[]): RenderElement {
  const chosen = view.tab;
  if (!view.kit.isTerminal) {
    return Choice(view.kit, {
      name: "tab",
      value: chosen,
      options: tabs.map(({ name, label, badge, isBadgeDim }, index) => ({
        value: name,
        label,
        hotkey: String(index + 1),
        badge: badge === 0 ? undefined : String(badge),
        isBadgeDim,
      })),
      lastTogether: LAST_TOGETHER,
      onSelect: selectTab($),
    });
  }
  return tabStrip(view.kit, tabs, chosen) ?? tabButtons($, view.kit, tabs, chosen);
}

function tabStrip({ els, bodyColumns: columns }: Kit, tabs: readonly Tab[], chosen: string): RenderElement | null {
  if (!("Client" in els)) {
    return null;
  }
  const { Box, Client } = els;
  return (
    <Box height={TAB_ROWS} flexShrink={0}>
      <Client
        key="tabs"
        module="./tab-strip.tsx"
        width={columns}
        height={TAB_ROWS}
        props={{ tabs, chosen, columns, rows: TAB_ROWS }}
      />
    </Box>
  );
}

/** For a terminal that runs no program in the pane. A Box of a fixed width around each keeps them on one line. */
function tabButtons($: EngineInterface, kit: Kit, tabs: readonly Tab[], chosen: string): RenderElement {
  const { Box, Button } = kit.els;
  const select = selectTab($);
  return (
    <Box flexDirection="row" flexWrap="nowrap" height={TAB_ROWS} flexShrink={0}>
      {placeTabs(tabs, kit.bodyColumns).map((place) => (
        <Box width={place.width} height={1} flexShrink={0} overflow="hidden">
          <Button key={`tab:${place.name}`} plain onPress={() => select(place.name)}>
            {drawLabel(kit.els, place, place.name === chosen)}
          </Button>
        </Box>
      ))}
    </Box>
  );
}
