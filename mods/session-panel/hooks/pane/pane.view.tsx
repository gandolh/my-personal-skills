import type { EngineInterface, RenderElement } from "claude-code";

import type { Kit } from "../ui/components";
import type { PaneView } from "./pane.service";
import type { Tab } from "./tab-places";
import { drawTabRow } from "./tab-row.view";

export type Frame = {
  tabs: readonly Tab[];
  body: readonly RenderElement[];
  /** The body is drawn from the foot of the room up, and what is higher than the room loses its top. */
  isFixed: boolean;
  under: RenderElement;
};

/**
 * The pane: tabs on top, the view, and the parts that stay under it. In the terminal it always has the pane's rows, so
 * the tabs stand still in every seat. A drawing one row higher would make Claude Code scroll all of it, tabs too, so
 * the box around it cuts what is too much. It cuts without a word and is only a guard: a view has to fit its room by
 * itself. In a pane too low for a view's least rows, the parts under it go first.
 */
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
    <Box flexDirection="column" height={view.kit.bodyRows} overflow="hidden">
      {drawTabRow($, view, tabs)}
      {isFixed ? drawFixed(view, body) : drawRoom(view, body)}
      <Box paddingTop="md" flexShrink={0}>
        {under}
      </Box>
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

/** At least as high as the room, so what stands under it keeps its place. */
function drawRoom({ kit, room }: PaneView, sections: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column" gap="md" minHeight={room} flexShrink={0}>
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
