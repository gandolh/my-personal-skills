import type { EngineInterface, RenderElement } from "claude-code";

import type { Kit } from "../ui/components";
import { SCROLLBAR_ROOM } from "../ui/components";
import type { PaneView } from "./pane.service";
import type { Tab } from "./tab-places";
import { drawTabRow } from "./tab-row.view";

export type { Tab } from "./tab-places";

export type Frame = {
  tabs: readonly Tab[];
  body: readonly RenderElement[];
  under: readonly (RenderElement | null)[];
};

/** The pane: tabs on top, a part that scrolls, and the parts that stay under it. */
export function drawFrame($: EngineInterface, view: PaneView, { tabs, body, under }: Frame): RenderElement {
  const { Box } = view.kit.els;
  if (!view.kit.isTerminal) {
    return (
      <Box flexDirection="column" gap="md">
        {drawTabRow($, view, tabs)}
        {drawBody(view.kit, body)}
        {under}
      </Box>
    );
  }
  // The row of tabs ends in a blank row of its own, so there is no gap under it.
  return (
    <Box flexDirection="column">
      {drawTabRow($, view, tabs)}
      {drawBody(view.kit, body)}
      {under.map((part) => (part === null ? null : <Box paddingTop="md">{part}</Box>))}
    </Box>
  );
}

/** A desktop widget: no tabs, because a click may not reach it. */
export function drawWidget({ kit }: PaneView, parts: readonly (RenderElement | null)[]): RenderElement {
  const { Box } = kit.els;
  return (
    <Box flexDirection="column" gap="md">
      {parts}
    </Box>
  );
}

function drawBody(kit: Kit, sections: readonly RenderElement[]): RenderElement {
  const { Box } = kit.els;
  if (!kit.isTerminal) {
    return (
      <Box flexDirection="column" gap="md">
        {sections}
      </Box>
    );
  }
  return (
    <Box flexDirection="column" gap="md" overflowY="scroll" paddingRight={SCROLLBAR_ROOM}>
      {sections}
    </Box>
  );
}
