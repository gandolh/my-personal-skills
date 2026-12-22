import type { EngineInterface, RenderElement } from "claude-code";

import type { Kit } from "../ui/components";
import { Choice, SCROLLBAR_ROOM } from "../ui/components";
import { selectTab } from "./pane.actions";
import type { PaneView } from "./pane.service";

export type Tab = {
  name: string;
  label: string;
  /** A count next to the name; 0 shows none. */
  badge: number;
};

export type Frame = {
  tabs: readonly Tab[];
  body: readonly RenderElement[];
  under: readonly (RenderElement | null)[];
};

/** The pane: tabs on top, a part that scrolls, and the parts that stay under it. */
export function drawFrame($: EngineInterface, view: PaneView, { tabs, body, under }: Frame): RenderElement {
  const { Box } = view.kit.els;
  return (
    <Box flexDirection="column" gap="md">
      {drawTabs($, view, tabs)}
      {drawBody(view.kit, body)}
      {under}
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

function drawTabs($: EngineInterface, view: PaneView, tabs: readonly Tab[]): RenderElement {
  return Choice(view.kit, {
    name: "tab",
    value: view.tab || (tabs[0]?.name ?? ""),
    options: tabs.map(({ name, label, badge }, index) => ({
      value: name,
      label,
      hotkey: String(index + 1),
      badge: badge === 0 ? undefined : String(badge),
    })),
    onSelect: selectTab($),
  });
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
