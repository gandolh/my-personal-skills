import type { EngineInterface, RenderElement } from "claude-code";

import type { Kit } from "../ui/components";
import { SCROLLBAR_ROOM } from "../ui/components";
import type { PaneView } from "./pane.service";
import type { Tab } from "./tab-places";
import { drawTabRow } from "./tab-row.view";

export type Frame = {
  tabs: readonly Tab[];
  body: readonly RenderElement[];
  /** The body takes the whole room at the pane's full width, and never scrolls. */
  isFixed: boolean;
  under: RenderElement;
};

/** The pane: tabs on top, a part that scrolls, and the parts that stay under it. */
export function drawFrame($: EngineInterface, view: PaneView, { tabs, body, isFixed, under }: Frame): RenderElement {
  const { Box } = view.kit.els;
  if (!view.kit.isTerminal) {
    return (
      <Box flexDirection="column" gap="md">
        {drawTabRow($, view, tabs)}
        {drawSections(view.kit, body)}
        {under}
      </Box>
    );
  }
  // The row of tabs ends in a blank row of its own, so there is no gap under it.
  return (
    <Box flexDirection="column">
      {drawTabRow($, view, tabs)}
      {isFixed ? drawFixed(view, body) : drawScrolling(view.kit, body)}
      <Box paddingTop="md">{under}</Box>
    </Box>
  );
}

/** A desktop widget: no tabs, because a click may not reach it. */
export function drawWidget({ kit }: PaneView, parts: readonly RenderElement[]): RenderElement {
  return drawSections(kit, parts);
}

function drawSections(kit: Kit, sections: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column" gap="md">
      {sections}
    </Box>
  );
}

function drawScrolling(kit: Kit, sections: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column" gap="md" overflowY="scroll" paddingRight={SCROLLBAR_ROOM}>
      {sections}
    </Box>
  );
}

/** As high as the room. A body that is higher loses its top. */
function drawFixed({ kit, room }: PaneView, body: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column" height={room} flexShrink={0} overflow="hidden">
      {body}
    </Box>
  );
}
